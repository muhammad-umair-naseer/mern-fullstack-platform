import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Search, ShieldCheck } from 'lucide-react';
import PageHero from '../../../components/PageHero.jsx';
import Seo from '../../../seo/Seo.jsx';
import { api } from '../../../lib/api.js';
import './VerifyCertificate.css';

export default function VerifyCertificate() {
  const [code, setCode] = useState('');
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function verify(event) {
    event.preventDefault();
    if (busy) return;
    const id = code.trim().toUpperCase().replace(/[\s–—]/g, '-');
    if (!/^CTX-[A-Z0-9]{4}-[A-Z0-9]{6}$/.test(id)) {
      setError('Enter the full ID in the format CTX-XXXX-XXXXXX.');
      return;
    }
    setCode(id);
    setError('');
    setBusy(true);
    try {
      const { data } = await api('/learn/certificate/' + id, { auth:false });
      if (data?.code !== id) throw new Error();
      setRecord(data);
    } catch (err) {
      setError(err.status === 404 ? 'No certificate found. Check the ID and try again.'
        : 'We couldn’t check this ID right now. Please try again shortly.');
    } finally { setBusy(false); }
  }

  return <main className="cert-check">
    <Seo title="Verify a certificate" description="Check a Cortexis course certificate using its unique certificate ID." path="/verify" />
    <PageHero label="Cortexis Academy" lines={['Verify a', <em key="title">certificate.</em>]}
      lede="Enter the ID printed on a Cortexis certificate to check who earned it, the course and the issue date."
      visual={<section className="cert-lookup" aria-label="Certificate lookup">
        <div className="cert-lookup-head"><ShieldCheck size={22} aria-hidden="true" /> Certificate registry</div>
        <div aria-live="polite">
          {record ? <div className="cert-match">
            <h2><BadgeCheck aria-hidden="true" /> Certificate verified</h2>
            <dl>{[['Awarded to',record.learnerName],['Course',record.courseTitle],
              ['Issued',new Date(record.issuedAt).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})],
              ['Certificate ID',record.code]].map(([key,value]) =>
                <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
            <Link className="btn lx-btn" to={'/certificate/' + record.code}>View certificate <ArrowRight size={17}/></Link>
            <button type="button" onClick={() => { setRecord(null); setCode(''); }}>Check another ID</button>
          </div> : <form onSubmit={verify}>
            <label htmlFor="certificate-id">Certificate ID</label>
            <input id="certificate-id" placeholder="CTX-XXXX-XXXXXX" value={code} onChange={e => { setCode(e.target.value); setError(''); }}
              required maxLength={48} autoComplete="off" spellCheck={false} disabled={busy} aria-describedby="cert-help" />
            <p id="cert-help" className={error ? 'cert-check-error' : ''}>{error || 'Look for the code beginning with CTX on your certificate.'}</p>
            <button className="btn lx-btn" disabled={busy}><Search size={17} aria-hidden="true" />{busy ? 'Checking…' : 'Verify Certificate'}</button>
          </form>}
        </div>
      </section>}>
      <div className="cert-sample" aria-hidden="true">
        <div className="cert-mini"><span>CORTEXIS</span><i/><i/><i/><BadgeCheck size={22}/><b>CTX-XXXX-XXXXXX</b></div>
        <p>Have a printed copy?<br/>Scan its QR code to open the certificate directly.</p>
      </div>
    </PageHero>
  </main>;
}
