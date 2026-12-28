import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAppUser, getAuthenticatedUser } from "@/lib/auth/permissions";
import { db } from "@/src/prisma/db";
const headers={"Cache-Control":"no-store, private"};
const currentUser = async (request: NextRequest) => request.headers.get("X-Team-Keh-Client") === "app" ? await getAuthenticatedAppUser() : await getAuthenticatedUser();
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await currentUser(request); if(!user)return json({success:false,message:"Sign in required."},401);
 const id=Number((await context.params).id); if(!Number.isSafeInteger(id)||id<1)return json({success:false,message:"Invalid attempt."},400);
 try{const a=await db.orm.public.CBTAttempt.where({id,userId:user.id}).first();if(!a)return json({success:false,message:"Attempt not found."},404);
 const qs=(await db.orm.public.CBTAttemptQuestion.where({attemptId:id}).all()).sort((x:any,y:any)=>x.position-y.position);
 const exam=await db.orm.public.CBTExam.where({id:a.examId}).first();
 return json({success:true,attempt:{id:a.id,status:a.status,mode:a.mode,percentage:a.percentage,correctCount:a.correctCount,questionCount:a.questionCount,submittedAt:a.submittedAt,examTitle:exam?.title},questions:qs.map((q:any)=>({id:q.id,position:q.position,text:q.questionTextSnapshot,options:JSON.parse(q.optionsSnapshot),selectedOptionKey:q.selectedOptionKey,isCorrect:q.isCorrect,correctOptionKey:a.status==="SUBMITTED"?q.correctOptionKey:undefined,explanation:a.status==="SUBMITTED"&&(a.mode==="LEARNING"||exam?.showExplanations)?q.explanationSnapshot:null}))});
 }catch(e){console.error("CBT attempt retrieval failed:",e);return json({success:false,message:"Unable to load this attempt."},500)}
}
export async function PATCH(request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await currentUser(request);if(!user)return json({success:false,message:"Sign in required."},401);
 const id=Number((await context.params).id);if(!Number.isSafeInteger(id)||id<1)return json({success:false,message:"Invalid attempt."},400);
 try{const attempt=await db.orm.public.CBTAttempt.where({id,userId:user.id}).first();if(!attempt)return json({success:false,message:"Attempt not found."},404);if(attempt.status!=="IN_PROGRESS")return json({success:false,message:"This attempt has already been submitted."},409);
 const exam=await db.orm.public.CBTExam.where({id:attempt.examId}).first();
 const timedOut=attempt.mode==="EXAM"&&Boolean(exam?.durationMinutes)&&Date.now()>new Date(attempt.startedAt).getTime()+Number(exam?.durationMinutes)*60000;
 const body=await request.json();const answers=body?.answers;if(!Array.isArray(answers))return json({success:false,message:"Invalid answers."},400);
 const qs=await db.orm.public.CBTAttemptQuestion.where({attemptId:id}).all();const answerMap=new Map<number,string>();for(const item of answers){const qid=Number(item?.questionId),key=typeof item?.optionKey==="string"?item.optionKey:"";if(!Number.isSafeInteger(qid)||!key)return json({success:false,message:"One or more answers are invalid."},400);answerMap.set(qid,key)}
 let earned=0,correct=0;for(const q of qs as any[]){const selected=timedOut?null:(answerMap.get(q.id)??null);const valid=selected===null||JSON.parse(q.optionsSnapshot).some((o:any)=>o.key===selected);if(!valid)return json({success:false,message:"An answer does not belong to its question."},400);const isCorrect=selected!==null&&selected===q.correctOptionKey;if(isCorrect){earned+=q.points;correct++}await db.orm.public.CBTAttemptQuestion.where({id:q.id,attemptId:id}).update({selectedOptionKey:selected,isCorrect});}
 const percentage=attempt.totalPoints>0?Math.round((earned/attempt.totalPoints)*10000)/100:0;await db.orm.public.CBTAttempt.where({id,userId:user.id}).update({status:"SUBMITTED",submittedAt:new Date(),earnedPoints:earned,correctCount:correct,percentage});
 const updated=await db.orm.public.CBTAttemptQuestion.where({attemptId:id}).all();
 return json({success:true,timedOut,result:{earnedPoints:earned,totalPoints:attempt.totalPoints,correctCount:correct,questionCount:attempt.questionCount,percentage},questions:updated.sort((a:any,b:any)=>a.position-b.position).map((q:any)=>({id:q.id,position:q.position,text:q.questionTextSnapshot,options:JSON.parse(q.optionsSnapshot),selectedOptionKey:q.selectedOptionKey,isCorrect:q.isCorrect,correctOptionKey:q.correctOptionKey,explanation:attempt.mode==="LEARNING"||exam?.showExplanations?q.explanationSnapshot:null}))});
 }catch(e){console.error("CBT submission failed:",e);return json({success:false,message:"Unable to submit this attempt."},500)}
}
