import {NextRequest} from "next/server";
import {z} from "zod";
import {requireAdminForApi} from "@/lib/auth/session";
import {connectDB} from "@/lib/db";
import {Expense} from "@/models/Expense";
import {jsonOk,jsonError,handleApiError} from "@/lib/api-response";
export async function POST(req:NextRequest){try{const admin=await requireAdminForApi();if(!admin)return jsonError("Forbidden",403);const p=z.object({description:z.string().trim().min(1).max(200),category:z.string().trim().min(1).max(60),amount:z.number().finite().positive().max(100000000),incurredAt:z.iso.date()}).parse(await req.json());await connectDB();await Expense.create({...p,incurredAt:new Date(`${p.incurredAt}T00:00:00+06:00`),createdBy:admin.id});return jsonOk({saved:true},201)}catch(e){return handleApiError(e)}}
