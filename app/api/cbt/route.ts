import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAppUser, getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";

const headers = { "Cache-Control": "no-store, private" };
const currentUser = async (request: NextRequest) => request.headers.get("X-Team-Keh-Client") === "app" ? await getAuthenticatedAppUser() : await getAuthenticatedUser();
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });

export async function GET(request: NextRequest) {
  const user = await currentUser(request);
  if (!user) return json({ success: false, message: "Sign in to access CBT practice." }, 401);
  try {
    const [courses, exams, grants, attempts] = await Promise.all([
      db.orm.public.Course.all(), db.orm.public.CBTExam.all(),
      db.orm.public.CBTAccessGrant.where({ userId: user.id }).all(),
      db.orm.public.CBTAttempt.where({ userId: user.id }).all(),
    ]);
    const courseMap = new Map(courses.map((c: any) => [c.id, c]));
    const now = Date.now();
    const available = exams.filter((e: any) => e.status === "PUBLISHED")
      .sort((a: any,b: any) => a.title.localeCompare(b.title))
      .map((e: any) => {
        const accessGranted = e.accessLevel === "FREE" || grants.some((g: any) => g.examId === e.id && g.status === "ACTIVE" && !g.revokedAt && new Date(g.startsAt).getTime() <= now && (!g.expiresAt || new Date(g.expiresAt).getTime() > now));
        return { id:e.id,title:e.title,description:e.description,courseId:e.courseId,courseName:(courseMap.get(e.courseId) as any)?.name ?? "Course",accessLevel:e.accessLevel,locked:!accessGranted,mode:e.mode,durationMinutes:e.durationMinutes,questionCount:0,allowRetakes:e.allowRetakes,attempts:attempts.filter((a:any)=>a.examId===e.id).length };
      });
    const links = await db.orm.public.CBTExamQuestion.all();
    for (const e of available) e.questionCount = links.filter((q:any)=>q.examId===e.id).length;
    return json({ success:true, exams:available, courses:courses.filter((c:any)=>c.isActive).map((c:any)=>({id:c.id,code:c.code,name:c.name})), recentAttempts:attempts.sort((a:any,b:any)=>new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime()).slice(0,20).map((a:any)=>({id:a.id,examId:a.examId,examTitle:exams.find((e:any)=>e.id===a.examId)?.title||`Exam ${a.examId}`,mode:a.mode,status:a.status,percentage:a.percentage,correctCount:a.correctCount,questionCount:a.questionCount,createdAt:a.createdAt,submittedAt:a.submittedAt})) });
  } catch (error) {
    console.error("CBT listing failed:",error);
    return json({ success:false,message:"CBT is not ready yet. The CBT database foundation must be installed and generated first." },503);
  }
}

export async function POST(request: NextRequest) {
  const user = await currentUser(request);
  if (!user) return json({success:false,message:"Sign in to start a practice session."},401);
  try {
    const body = await request.json();
    const examId = Number(body?.examId);
    const mode = body?.mode === "LEARNING" ? "LEARNING" : "EXAM";
    if (!Number.isSafeInteger(examId) || examId < 1) return json({success:false,message:"Select a valid exam."},400);
    const exam = await db.orm.public.CBTExam.where({id:examId}).first();
    if (!exam || exam.status !== "PUBLISHED") return json({success:false,message:"This exam is not available."},404);
    if (exam.mode !== "BOTH" && exam.mode !== mode) return json({success:false,message:"This exam is not available in the selected mode."},403);
    if (exam.accessLevel === "PREMIUM") {
      const grants = await db.orm.public.CBTAccessGrant.where({userId:user.id,examId,status:"ACTIVE"}).all();
      const now = Date.now();
      if (!grants.some((g:any)=>!g.revokedAt && new Date(g.startsAt).getTime()<=now && (!g.expiresAt || new Date(g.expiresAt).getTime()>now))) return json({success:false,message:"Premium access has not been granted for this exam."},403);
    }
    const prior = await db.orm.public.CBTAttempt.where({userId:user.id,examId}).all();
    if (!exam.allowRetakes && prior.some((a:any)=>a.status === "SUBMITTED")) return json({success:false,message:"Retakes are disabled for this exam."},403);
    const joins = (await db.orm.public.CBTExamQuestion.where({examId}).all()).sort((a:any,b:any)=>a.position-b.position);
    if (!joins.length) return json({success:false,message:"This exam has no questions yet."},400);
    const questions = await db.orm.public.CBTQuestion.all();
    const options = await db.orm.public.CBTOption.all();
    const active = joins.map((j:any)=>({join:j,question:questions.find((q:any)=>q.id===j.questionId)})).filter((x:any)=>{
      if (x.question?.status !== "PUBLISHED") return false;
      const choices = options.filter((o:any)=>o.questionId===x.question.id);
      return choices.length >= 2 && choices.filter((o:any)=>o.isCorrect).length === 1;
    });
    if (!active.length) return json({success:false,message:"This exam has no valid published questions."},400);
    if (exam.randomizeQuestions) active.sort(()=>Math.random()-.5);
    const attempt = await db.orm.public.CBTAttempt.create({userId:user.id,examId,mode,status:"IN_PROGRESS",questionCount:active.length,totalPoints:active.reduce((s:number,x:any)=>s+x.join.points,0),earnedPoints:0,correctCount:0});
    for (let i=0;i<active.length;i++) {
      const {join,question}=active[i];
      if (!question) continue;
      let questionOptions = options.filter((o:any)=>o.questionId===question.id).sort((a:any,b:any)=>a.sortOrder-b.sortOrder);
      if (exam.randomizeOptions) questionOptions=questionOptions.slice().sort(()=>Math.random()-.5);
      const correct = questionOptions.find((o:any)=>o.isCorrect);
      if (questionOptions.length<2 || !correct) continue;
      await db.orm.public.CBTAttemptQuestion.create({attemptId:attempt.id,sourceQuestionId:question.id,position:i+1,questionTextSnapshot:question.questionText,explanationSnapshot:question.explanation,optionsSnapshot:JSON.stringify(questionOptions.map((o:any)=>({key:o.optionKey,text:o.optionText}))),correctOptionKey:correct.optionKey,selectedOptionKey:null,isCorrect:null,points:join.points});
    }
    const snapshots=await db.orm.public.CBTAttemptQuestion.where({attemptId:attempt.id}).all();
    return json({success:true,attemptId:attempt.id,startedAt:attempt.startedAt,mode,exam:{title:exam.title,durationMinutes:exam.durationMinutes,showExplanations:exam.showExplanations},questions:snapshots.sort((a:any,b:any)=>a.position-b.position).map((q:any)=>({id:q.id,position:q.position,text:q.questionTextSnapshot,options:JSON.parse(q.optionsSnapshot),...(mode==="LEARNING"?{correctOptionKey:q.correctOptionKey,explanation:q.explanationSnapshot}: {})}))},201);
  } catch(error) {
    console.error("CBT attempt start failed:",error);
    return json({success:false,message:"Unable to start this CBT session."},500);
  }
}

