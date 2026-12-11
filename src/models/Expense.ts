import "server-only";
import mongoose,{Schema,type Model,type InferSchemaType} from "mongoose";
const schema=new Schema({description:{type:String,required:true,maxlength:200},category:{type:String,required:true,maxlength:60},amount:{type:Number,required:true,min:0.01},incurredAt:{type:Date,required:true,index:true},createdBy:{type:Schema.Types.ObjectId,required:true}},{timestamps:true});
type ExpenseRecord=InferSchemaType<typeof schema>;
export const Expense:Model<ExpenseRecord>=(mongoose.models.Expense as Model<ExpenseRecord> | undefined)||mongoose.model<ExpenseRecord>("Expense",schema);
