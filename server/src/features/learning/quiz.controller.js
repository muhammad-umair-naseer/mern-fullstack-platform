import { getDB } from '../../setup/db.js';
import { courseBySlug, enrollmentFor, computeGates, finishedLessonIds, PASS_MARK } from './progress.service.js';
import { keyPoint } from './recap.js';
import { loadQuestions, gradeAndRespond, strip } from './quiz.service.js';

/** Topic and chapter quizzes. The final exam lives in final.controller.js. */

/** A topic's own quiz. Must be passed before the next topic unlocks. */
export const getTopicQuiz = async (req, res) => {
  const db = getDB();
  const lesson = await db
    .prepare(
      `SELECT l.id, l.title, l.position, ch.id AS chapterId, ch.position AS chapterPosition, ch.courseId
       FROM lessons l JOIN chapters ch ON ch.id = l.chapterId WHERE l.id = ?`
    )
    .get(req.params.lessonId);
  if (!lesson) return res.status(404).json({ message: 'Topic not found' });
  if (!(await enrollmentFor(req.user.id, lesson.courseId))) {
    return res.status(403).json({ message: 'Not enrolled in this course' });
  }

  const course = await db.prepare('SELECT * FROM courses WHERE id = ?').get(lesson.courseId);
  const gate = (await computeGates(req.user.id, course)).lessons[lesson.id];
  if (!gate?.quizUnlocked) {
    return res.status(403).json({
      message: gate?.unlocked ? 'Read the topic before taking its quiz' : gate?.reason || 'Locked',
    });
  }

  const questions = await loadQuestions(course.id, null, lesson.id);
  if (!questions.length) return res.status(404).json({ message: 'This topic has no quiz' });

  res.json({
    data: { lesson, questions: questions.map(strip), passMark: Math.round(PASS_MARK * 100) },
  });
};

export const submitTopicQuiz = async (req, res) => {
  const db = getDB();
  const lesson = await db
    .prepare('SELECT l.id, ch.courseId FROM lessons l JOIN chapters ch ON ch.id = l.chapterId WHERE l.id = ?')
    .get(req.params.lessonId);
  if (!lesson) return res.status(404).json({ message: 'Topic not found' });

  const course = await db.prepare('SELECT * FROM courses WHERE id = ?').get(lesson.courseId);
  if (!(await enrollmentFor(req.user.id, course.id))) {
    return res.status(403).json({ message: 'Not enrolled in this course' });
  }

  const gate = (await computeGates(req.user.id, course)).lessons[lesson.id];
  if (!gate?.quizUnlocked) {
    return res.status(403).json({ message: gate?.reason || 'This quiz is locked' });
  }

  const questions = await loadQuestions(course.id, null, lesson.id);
  const result = await gradeAndRespond(req, res, { course, chapterId: null, lessonId: lesson.id, questions });
  if (!result) return;
  res.json({ data: result });
};

export const getChapterQuiz = async (req, res) => {
  const db = getDB();
  const chapter = await db.prepare('SELECT * FROM chapters WHERE id = ?').get(req.params.chapterId);
  if (!chapter) return res.status(404).json({ message: 'Chapter not found' });
  if (!(await enrollmentFor(req.user.id, chapter.courseId))) {
    return res.status(403).json({ message: 'Not enrolled in this course' });
  }

  const course = await db.prepare('SELECT * FROM courses WHERE id = ?').get(chapter.courseId);
  const gate = (await computeGates(req.user.id, course)).quizzes[chapter.id];
  if (!gate?.unlocked) {
    return res.status(403).json({ message: gate?.reason || 'This quiz is locked' });
  }

  const questions = await loadQuestions(chapter.courseId, chapter.id);
  res.json({
    data: { chapter, questions: questions.map(strip), passMark: Math.round(PASS_MARK * 100) },
  });
};

export const submitChapterQuiz = async (req, res) => {
  const db = getDB();
  const chapter = await db.prepare('SELECT * FROM chapters WHERE id = ?').get(req.params.chapterId);
  if (!chapter) return res.status(404).json({ message: 'Chapter not found' });
  const course = await db.prepare('SELECT * FROM courses WHERE id = ?').get(chapter.courseId);
  if (!(await enrollmentFor(req.user.id, course.id))) {
    return res.status(403).json({ message: 'Not enrolled in this course' });
  }

  const gate = (await computeGates(req.user.id, course)).quizzes[chapter.id];
  if (!gate?.unlocked) {
    return res.status(403).json({ message: gate?.reason || 'This quiz is locked' });
  }

  const questions = await loadQuestions(course.id, chapter.id);
  const result = await gradeAndRespond(req, res, { course, chapterId: chapter.id, questions });
  if (!result) return;
  res.json({ data: result });
};

// GET /api/learn/courses/:slug/chapters/:position/complete
// The page after a passed chapter quiz: the score, a recap and what comes next.
// Only for a learner who has passed that quiz.
export const getChapterComplete = async (req, res) => {
  const db = getDB();
  const course = await courseBySlug(req.params.slug);
  const chapters = course ? await db.prepare('SELECT * FROM chapters WHERE courseId = ? ORDER BY position').all(course.id) : [];
  const at = chapters.findIndex((c) => c.position === Number(req.params.position));
  if (at < 0) return res.status(404).json({ message: 'Chapter not found' });
  const chapter = chapters[at];

  const attempt = (await enrollmentFor(req.user.id, course.id)) && (await db
    .prepare('SELECT score, total FROM quiz_attempts WHERE userId = ? AND chapterId = ? AND passed = 1 ORDER BY id DESC LIMIT 1')
    .get(req.user.id, chapter.id));
  if (!attempt) return res.status(403).json({ message: `Pass the Chapter ${chapter.position} quiz first` });

  const gates = await computeGates(req.user.id, course);
  const lessons = await db.prepare('SELECT id, title, body FROM lessons WHERE chapterId = ? ORDER BY position').all(chapter.id);
  const recap = await Promise.all(lessons.map(async (l) => ({
    title: l.title,
    keyPoint: keyPoint(l.title, l.body, (await loadQuestions(course.id, null, l.id)).map((q) => q.explanation)),
  })));

  const following = chapters[at + 1];
  const first = following && (await db.prepare('SELECT id FROM lessons WHERE chapterId = ? ORDER BY position LIMIT 1').get(following.id));
  const total = Object.keys(gates.lessons).length;
  const completed = finishedLessonIds(gates).length;
  res.json({
    data: {
      course: { title: course.title, chapters: chapters.length },
      chapter: { position: chapter.position, title: chapter.title },
      score: attempt.score,
      total: attempt.total,
      percent: Math.round((attempt.score / attempt.total) * 100),
      recap,
      progress: { completed, total, percent: total ? Math.round((completed / total) * 100) : 0 },
      // lessonId is null, and finalUnlocked false, only if topics were added to an earlier chapter since.
      next: following ? {
        position: following.position,
        title: following.title,
        summary: following.summary,
        lessonId: first && gates.lessons[first.id].unlocked ? first.id : null,
      } : null,
      finalUnlocked: gates.final.unlocked,
    },
  });
};
