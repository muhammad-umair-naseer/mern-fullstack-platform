import importlib.util
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError


def load(filename):
    spec = importlib.util.spec_from_file_location(filename, Path(__file__).with_name(filename))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


purger = load("cloudflare-purge.py")
installer = load("install-cache-hook.py")
BASE = "https://cortexissolutionhub.com"


class CacheTests(unittest.TestCase):
    def test_allowlist_excludes_private_dynamic_and_foreign_urls(self):
        for url in [BASE + "/api/admin/test.js", BASE + "/login", BASE + "/.env",
                    "https://admin.cortexissolutionhub.com/js/main.js",
                    "https://sketch.cortexissolutionhub.com/socket.io/socket.io.js",
                    "https://evil.example/img/x.png", "http://cortexissolutionhub.com/cortexis-mark.png"]:
            self.assertFalse(purger.eligible(url), url)
        self.assertTrue(purger.eligible(BASE + "/vendor/standard_fonts/LiberationSans-Regular.ttf"))

    def test_purge_covers_the_copies_with_an_origin_header(self):
        url = "https://typedash.cortexissolutionhub.com/js/main.js"
        self.assertEqual(purger.purge_entries([url]), [
            url,
            {"url": url, "headers": {"Origin": BASE}},
            {"url": url, "headers": {"Origin": "https://typedash.cortexissolutionhub.com"}}])
        self.assertEqual(len(purger.purge_entries([BASE + "/favicon.ico"])), 2)

    def test_verify_fails_when_only_the_origin_copy_is_old(self):
        url = "https://typedash.cortexissolutionhub.com/js/main.js"
        fetch = lambda u, host=None, origin=None: (b"200", "old" if origin else "new")
        with patch.object(purger, "fetch_content", fetch), patch.object(purger.time, "sleep"):
            with self.assertRaisesRegex(RuntimeError, "Origin: https"):
                purger.verify([url], {url: "new"})

    def test_changed_deleted_new_and_rollback_urls(self):
        old = {"unchanged": "a", "changed": "b", "deleted": "c"}
        new = {"unchanged": "a", "changed": "d", "new": "e"}
        self.assertEqual(purger.changed_urls(old, new), ["changed", "deleted", "new"])
        self.assertEqual(purger.changed_urls(new, old), ["changed", "deleted", "new"])

    def test_manifest_discovers_query_variants_without_foreign_or_private_urls(self):
        result = purger.manifest(purger.DOMAIN, {
            "files": {"/favicon.ico": "abc", "/api/a.js": "secret"},
            "refs": [["/index.html", "/favicon.ico?v=2"],
                     ["/index.html", "https://evil.example/favicon.ico?v=2"],
                     ["/index.html", "/favicon.ico?v=3#top"]]})
        self.assertEqual(set(result), {BASE + "/favicon.ico", BASE + "/favicon.ico?v=2",
                                      BASE + "/favicon.ico?v=3"})

    def test_real_node_collector_hashes_files_and_finds_queries(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "favicon.ico").write_bytes(b"icon")
            (root / "index.html").write_text('<link href="/favicon.ico?v=2">')
            result = subprocess.run(["node", "-e", purger.COLLECT,
                                     json.dumps([[str(root), "/"]])],
                                    capture_output=True, check=True)
            data = json.loads(result.stdout)
            self.assertEqual(data["files"]["/favicon.ico"], purger.hashlib.sha256(b"icon").hexdigest())
            self.assertIn(["/index.html", "/favicon.ico?v=2"], data["refs"])

    def test_query_scanner_rejects_live_dry_run_code_fragments(self):
        fragments = ["?", r"?:,\s*([\d.]+", r"?!\/\/", r"?:=\s*([^,;]+",
                     "?UA[3]:UA[1],version:mode||parseFloat(UA[1]===",
                     "/assets/test.js?", "/assets/test.js?${version}"]
        result = purger.manifest(purger.DOMAIN, {
            "files": {"/assets/test.js": "abc"},
            "refs": [["/assets/test.js", ref] for ref in fragments] +
                    [["/index.html", "/assets/test.js?v=2&lang=en"]]})
        self.assertEqual(set(result), {BASE + "/assets/test.js",
                                      BASE + "/assets/test.js?v=2&lang=en"})

    def test_api_batches_only_files_and_retries_429(self):
        urls = [BASE + "/assets/x%d.js" % i for i in range(101)]
        requests = []

        class FakeOpener:
            def open(self, req, **kwargs):
                requests.append(json.loads(req.data))
                if len(requests) == 1:
                    raise HTTPError(req.full_url, 429, "rate limit", {}, None)
                return io.BytesIO(b'{"success":true}')

        with patch.object(purger, "build_opener", return_value=FakeOpener()), patch.object(purger.time, "sleep"):
            purger.purge(urls, "a" * 32, "dummy-test-token")
        self.assertEqual([len(r["files"]) for r in requests], [100, 100, 100, 2])   # a 429 retry, then 101 URLs x 2 copies
        self.assertTrue(all(set(r) == {"files"} for r in requests))

    def test_api_failure_is_not_reported_as_success(self):
        class FakeOpener:
            def open(self, *args, **kwargs):
                return io.BytesIO(b'{"success":false}')
        with patch.object(purger, "build_opener", return_value=FakeOpener()):
            with self.assertRaisesRegex(RuntimeError, "rejected"):
                purger.purge([BASE + "/favicon.ico"], "a" * 32, "dummy-test-token")

    def test_hit_is_not_enough_if_bytes_are_stale(self):
        with patch.object(purger, "fetch_content", return_value=(b"200", "old-hash")), \
                patch.object(purger.time, "sleep"):
            with self.assertRaisesRegex(RuntimeError, "verification failed"):
                purger.verify([BASE + "/favicon.ico"], {BASE + "/favicon.ico": "new-hash"})

    def test_deleted_asset_checks_origin_fallback(self):
        with patch.object(purger, "fetch_content", return_value=(b"200", "html")) as fetch:
            purger.verify([BASE + "/assets/deleted.js"], {})
        self.assertIn("127.0.0.1:5000", fetch.call_args_list[0].args[0])

    def test_hook_only_after_readiness_and_idempotent(self):
        source = '  if curl -fsS -o /dev/null http://127.0.0.1:5000/ready; then\n' + installer.MARKER + '    exit 0\n  fi\n'
        output = installer.patched(source)
        self.assertEqual(installer.patched(output), output)
        self.assertLess(output.index("/ready; then"), output.index("cloudflare-purge.py"))
        self.assertLess(output.index("cloudflare-purge.py"), output.index("Website is ready."))
        self.assertIn("exit 2", output)
        with self.assertRaises(RuntimeError):
            installer.patched('echo "different deploy script"\n')


class CredentialModeTests(unittest.TestCase):
    def test_owner_only_or_shared_group_read(self):
        import grp, os
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "creds.json"
            f.write_text(json.dumps({"zone_id": "a" * 32, "api_token": "t" * 40}))
            os.chmod(f, 0o600)
            purger.credentials(f)
            for bad in (0o644, 0o660, 0o604):
                os.chmod(f, bad)
                with self.assertRaises(RuntimeError):
                    purger.credentials(f)
            os.chmod(f, 0o640)          # group read: only for the cortexis group
            shared = grp.getgrgid(f.stat().st_gid).gr_name == "cortexis"
            if shared:
                purger.credentials(f)
            else:
                with self.assertRaises(RuntimeError):
                    purger.credentials(f)


if __name__ == "__main__":
    unittest.main()
