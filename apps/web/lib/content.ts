import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { z } from "zod";

// next와 npm 스크립트는 모두 apps/web에서 실행됩니다.
export const CONTENT_DIR = path.resolve(process.cwd(), "../../content");

const text = z.string().trim().min(1);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD 형식이어야 합니다");
const source = z.strictObject({ title: text, url: z.url(), license: text.optional() });

const courseSchema = z.strictObject({
  id: z.string().regex(/^c[1-5]\d{2}$/),
  level: z.int().min(1).max(5),
  title: text,
  outcome: text,
  summary: text,
  prerequisites: z.array(text),
  outline: z.array(text).default([]),
});

const lessonSchema = z
  .strictObject({
    id: z.string().regex(/^c[1-5]\d{2}-\d{2}$/),
    title: text,
    objective: text,
    minutes: z.int().min(5).max(60),
    status: z.enum(["draft", "review", "published", "retired"]),
    version: z.int().min(1),
    reviewed_by: text.optional(),
    review_due: day,
    related_notes: z.array(text).default([]),
    sources: z.array(source).min(1),
  })
  .refine((l) => l.status !== "published" || l.reviewed_by, {
    message: "published 레슨에는 검토한 사람(reviewed_by)이 필요합니다",
    path: ["reviewed_by"],
  });

const exerciseSchema = z.strictObject({
  prompt: text,
  hints: z.array(text).min(1),
  solution: text,
});

const questionSchema = z
  .strictObject({
    id: text,
    question: text,
    options: z.array(text).min(2),
    answer: z.int().min(1),
    explanation: text,
  })
  .refine((q) => q.answer <= q.options.length, {
    message: "answer가 보기 개수를 넘습니다",
    path: ["answer"],
  })
  .refine((q) => new Set(q.options).size === q.options.length, {
    message: "같은 보기가 두 번 있습니다",
    path: ["options"],
  });
const quizSchema = z.array(questionSchema).min(3).max(5);

const noteSchema = z.strictObject({
  title: text,
  date: day,
  updated: day.optional(),
  author: text,
  url: z.url().optional(),
  sources: z.array(source).default([]),
});

const pathSchema = z.array(
  z.strictObject({ id: text, title: text, audience: text, steps: z.array(text).min(1) }),
);

export type Exercise = z.infer<typeof exerciseSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Lesson = z.infer<typeof lessonSchema> & {
  slug: string;
  file: string;
  body: string;
  exercise: Exercise;
  quiz: Question[];
};
export type Course = z.infer<typeof courseSchema> & { slug: string; lessons: Lesson[] };
export type Note = z.infer<typeof noteSchema> & { slug: string; body: string };
export type LearningPath = z.infer<typeof pathSchema>[number];
export type Content = { courses: Course[]; paths: LearningPath[]; notes: Note[] };

/** 콘텐츠를 모두 읽고 검사합니다. 오류는 하나씩 멈추지 않고 모아서 돌려줍니다. */
export function readContent(dir: string = CONTENT_DIR): { content: Content; errors: string[] } {
  const errors: string[] = [];
  const rel = (file: string) => path.relative(dir, file).replaceAll("\\", "/");

  function check<T extends z.ZodType>(schema: T, data: unknown, file: string): z.infer<T> | null {
    const result = schema.safeParse(data);
    if (result.success) return result.data;
    for (const issue of result.error.issues) {
      const where = issue.path.length ? ` [${issue.path.join(".")}]` : "";
      errors.push(`${rel(file)}${where}: ${issue.message}`);
    }
    return null;
  }

  function load<T extends z.ZodType>(schema: T, file: string): z.infer<T> | null {
    try {
      return check(schema, parse(fs.readFileSync(file, "utf8")), file);
    } catch (e) {
      errors.push(`${rel(file)}: 읽을 수 없습니다 (${(e as Error).message.split("\n")[0]})`);
      return null;
    }
  }

  function loadMarkdown<T extends z.ZodType>(schema: T, file: string) {
    try {
      const raw = fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
      const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
      if (!match) throw new Error("맨 위 --- 정보가 없습니다");
      const meta = check(schema, parse(match[1]), file);
      const body = match[2].trim();
      if (!body) errors.push(`${rel(file)}: 본문이 비어 있습니다`);
      return meta && { meta, body };
    } catch (e) {
      errors.push(`${rel(file)}: 읽을 수 없습니다 (${(e as Error).message.split("\n")[0]})`);
      return null;
    }
  }

  const list = (folder: string) => (fs.existsSync(folder) ? fs.readdirSync(folder).sort() : []);

  const courses: Course[] = [];
  const coursesDir = path.join(dir, "courses");
  for (const slug of list(coursesDir)) {
    const courseDir = path.join(coursesDir, slug);
    const course = load(courseSchema, path.join(courseDir, "course.yaml"));
    const lessons: Lesson[] = [];
    for (const lessonSlug of list(path.join(courseDir, "lessons"))) {
      const lessonDir = path.join(courseDir, "lessons", lessonSlug);
      const file = path.join(lessonDir, "lesson.md");
      const lesson = loadMarkdown(lessonSchema, file);
      const exercise = load(exerciseSchema, path.join(lessonDir, "exercise.yaml"));
      const quiz = load(quizSchema, path.join(lessonDir, "quiz.yaml"));
      if (quiz && new Set(quiz.map((q) => q.id)).size !== quiz.length)
        errors.push(`${rel(lessonDir)}/quiz.yaml: 문제 ID가 겹칩니다`);
      if (!lesson || !exercise || !quiz) continue;
      const expected = `${course?.id}-${lessonSlug.slice(0, 2)}`;
      if (course && lesson.meta.id !== expected)
        errors.push(`${rel(file)} [id]: 폴더 이름에 맞게 ${expected}이어야 합니다`);
      lessons.push({ ...lesson.meta, slug: lessonSlug, file: rel(file), body: lesson.body, exercise, quiz });
    }
    if (!course) continue;
    if (!slug.startsWith(`${course.id}-`))
      errors.push(`courses/${slug}: 폴더 이름은 ${course.id}-로 시작해야 합니다`);
    if (Number(course.id[1]) !== course.level)
      errors.push(`courses/${slug}/course.yaml [level]: ID(${course.id})의 단계와 다릅니다`);
    courses.push({ ...course, slug, lessons });
  }

  const notes: Note[] = [];
  const notesDir = path.join(dir, "notes");
  for (const name of list(notesDir).filter((n) => n.endsWith(".md"))) {
    const note = loadMarkdown(noteSchema, path.join(notesDir, name));
    if (note) notes.push({ ...note.meta, slug: name.slice(0, -3), body: note.body });
  }

  const paths = load(pathSchema, path.join(dir, "paths.yaml")) ?? [];

  const ids = new Set<string>();
  for (const course of courses) {
    if (ids.has(course.id)) errors.push(`courses/${course.slug}: 코스 ID ${course.id}가 겹칩니다`);
    ids.add(course.id);
  }
  const noteSlugs = new Set(notes.map((n) => n.slug));
  for (const course of courses) {
    for (const id of course.prerequisites)
      if (!ids.has(id)) errors.push(`courses/${course.slug}/course.yaml: 선수 코스 ${id}가 없습니다`);
    const lessonIds = course.lessons.map((l) => l.id);
    if (new Set(lessonIds).size !== lessonIds.length)
      errors.push(`courses/${course.slug}: 레슨 번호가 겹칩니다`);
    for (const lesson of course.lessons)
      for (const slug of lesson.related_notes)
        if (!noteSlugs.has(slug)) errors.push(`${lesson.file}: 실무 노트 ${slug}가 없습니다`);
  }
  const cycle = findCycle(courses);
  if (cycle) errors.push(`선수 코스가 서로 맞물려 있습니다: ${cycle.join(" → ")}`);

  const pathIds = paths.map((p) => p.id);
  if (new Set(pathIds).size !== pathIds.length) errors.push("paths.yaml: 경로 ID가 겹칩니다");
  for (const p of paths) {
    const byId = new Map(courses.map((c) => [c.id, c]));
    p.steps.forEach((id, i) => {
      const course = byId.get(id);
      if (!course) return errors.push(`paths.yaml [${p.id}]: 코스 ${id}가 없습니다`);
      for (const before of course.prerequisites)
        if (!p.steps.slice(0, i).includes(before))
          errors.push(`paths.yaml [${p.id}]: ${id} 앞에 선수 코스 ${before}가 필요합니다`);
    });
  }

  return { content: { courses, paths, notes }, errors };
}

function findCycle(courses: Course[]): string[] | null {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const done = new Set<string>();
  const visit = (id: string, trail: string[]): string[] | null => {
    if (trail.includes(id)) return [...trail.slice(trail.indexOf(id)), id];
    if (done.has(id)) return null;
    for (const next of byId.get(id)?.prerequisites ?? []) {
      const found = visit(next, [...trail, id]);
      if (found) return found;
    }
    done.add(id);
    return null;
  };
  for (const c of courses) {
    const found = visit(c.id, []);
    if (found) return found;
  }
  return null;
}

/** 화면용: 오류가 있으면 빌드를 멈추고, 공개할 레슨만 남깁니다. */
export function getContent(): Content {
  const { content, errors } = readContent();
  if (errors.length) throw new Error(`콘텐츠 오류 ${errors.length}개\n${errors.join("\n")}`);
  return {
    ...content,
    courses: content.courses.map((c) => ({
      ...c,
      lessons: c.lessons.filter((l) => l.status === "published" || l.status === "review"),
    })),
  };
}
