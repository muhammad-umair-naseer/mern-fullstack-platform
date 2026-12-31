import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { api } from '../../../lib/api.js';
import { AdSlot, NoAds } from '../../../lib/adsense.jsx';
import Seo from '../../../seo/Seo.jsx';
import LearnHero from '../components/LearnHero.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import { learnPhotos } from '../components/photos.js';
import '../components/Learn.css';

/**
 * After a passed chapter quiz: the score, a recap of the chapter and what
 * comes next. The server only answers a learner who has passed that quiz;
 * anyone else goes to the course page.
 */
const ChapterComplete = () => {
  const { slug, position } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    api(`/learn/courses/${slug}/chapters/${position}/complete`)
      .then((res) => { if (!cancelled) setData(res.data); })
      .catch((err) => { if (!cancelled) setError(err); });
    return () => { cancelled = true; };
  }, [slug, position]);

  if (error?.status === 403 || error?.status === 404) return <Navigate to={`/learn/${slug}`} replace />;

  if (error) {
    return (
      <main className="lp-error">
        <NoAds />
        <h1>Could not open the recap.</h1>
        <p>{error.message}</p>
        <Link to={`/learn/${slug}`} className="lx-link">
          <ArrowLeft size={15} aria-hidden="true" /> Back to the course
        </Link>
      </main>
    );
  }

  if (!data) {
    return (
      <div className="lx-route-loading" role="status" aria-label="Loading the recap">
        <span />
      </div>
    );
  }

  const { course, chapter, recap, progress, next, finalUnlocked } = data;
  const heading = `Chapter ${chapter.position} complete`;
  // Topics added to an earlier chapter since then can close the next step; the course page shows which.
  const action = next
    ? next.lessonId && { to: `/learn/${slug}/lesson/${next.lessonId}`, label: `Start Chapter ${next.position}` }
    : finalUnlocked && { to: `/learn/${slug}/final`, label: 'Go to the final exam' };
  const { to, label } = action || { to: `/learn/${slug}`, label: 'Continue the course' };

  return (
    <main className="lp">
      <Seo title={`${heading}: ${course.title}`} path={`/learn/${slug}/chapter/${chapter.position}/complete`} noindex />
      <div className="lp-wrap">
        <LearnHero
          back={{ to: `/learn/${slug}`, label: course.title }}
          index={String(chapter.position).padStart(2, '0')}
          label={heading}
          title={chapter.title}
          lede={`You passed the quiz with ${data.score} of ${data.total} correct.`}
          photo={learnPhotos.dashboard}
          chips={[{ value: `${data.percent}%`, label: 'quiz score' }]}
        />

        <div className="lp-narrow">
          <section aria-labelledby="recap-title">
            <div className="lp-section-head">
              <h2 id="recap-title" className="lp-section-title">What to remember</h2>
              <span className="lp-section-count">{recap.length} {recap.length === 1 ? 'topic' : 'topics'}</span>
            </div>
            <ol className="lp-recap lp-glass">
              {recap.map((topic) => (
                <li key={topic.title}>
                  <h3>{topic.title}</h3>
                  {topic.keyPoint && <p>{topic.keyPoint}</p>}
                </li>
              ))}
            </ol>
          </section>

          {/* Below the recap; the progress and next-chapter text keep it clear of the button. */}
          <AdSlot />

          <section className="lp-onward" aria-labelledby="onward-title">
            <div className="lp-section-head">
              <h2 id="onward-title" className="lp-section-title">Your progress</h2>
              <span className="lp-section-count">{progress.completed} of {progress.total} topics</span>
            </div>
            <ProgressBar percent={progress.percent} />

            <div className="lp-onward-next">
              <span className="lx-label">{next ? `Next: Chapter ${next.position} of ${course.chapters}` : 'Next: the final exam'}</span>
              <h3>{next ? next.title : 'Every chapter is done'}</h3>
              <p>{next ? next.summary : 'The next page explains the rules. The timer starts only when you press Start there.'}</p>
              <Link to={to} className="btn lx-btn">
                {label}
                <span className="lx-btn-disc" aria-hidden="true">
                  <ArrowRight size={15} />
                </span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};

export default ChapterComplete;
