import {NextRequest} from "next/server";
import {z} from "zod";
import {requireAdminForApi} from "@/lib/auth/session";
import {connectDB} from "@/lib/db";
import {Supplier,Accounting} from "@/models/BusinessRecords";
import {Order} from "@/models/Order";
import {jsonOk,jsonError,handleApiError} from "@/lib/api-response";
const id=z.string().regex(/^[a-f0-9]{24}$/i);
const money=z.number().finite().min(0).max(100000000);
const supplier=z.object({kind:z.literal("supplier"),id:id.optional(),name:z.string().trim().min(1).max(120),contact:z.string().max(120),phone:z.string().max(40),email:z.union([z.email(),z.literal("")]),notes:z.string().max(500),active:z.boolean()});
const accounting=z.object({kind:z.literal("accounting"),orderId:id,cogs:money,courier:money,fees:money,tax:money,refund:money});
export async function POST(req:NextRequest){try{const admin=await requireAdminForApi();if(!admin)return jsonError("Forbidden",403);const origin=req.headers.get("origin");if(origin!==req.nextUrl.origin && origin!==process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/,""))return jsonError("Invalid request origin",403);const p=z.discriminatedUnion("kind",[supplier,accounting]).parse(await req.json());await connectDB();if(p.kind==="supplier"){const {kind,id,...fields}=p;if(id){const row=await Supplier.findByIdAndUpdate(id,{$set:fields},{runValidators:true});if(!row)return jsonError("Supplier not found",404)}else await Supplier.create({...fields,createdBy:admin.id});}else{const {kind,orderId,...fields}=p;const order=await Order.findById(orderId).select("total").lean();if(!order)return jsonError("Order not found",404);if(fields.refund>order.total)return jsonError("Refund exceeds order total",400);await Accounting.findOneAndUpdate({orderId},{$set:{...fields,updatedBy:admin.id}},{upsert:true,runValidators:true});}return jsonOk({saved:true})}catch(e){return handleApiError(e)}}
