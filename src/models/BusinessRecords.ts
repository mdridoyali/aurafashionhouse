import "server-only";
import mongoose,{Schema,type Model,type InferSchemaType} from "mongoose";
const supplierSchema=new Schema({name:{type:String,required:true,maxlength:120},contact:{type:String,maxlength:120},phone:{type:String,maxlength:40},email:{type:String,maxlength:160},notes:{type:String,maxlength:500},active:{type:Boolean,default:true},createdBy:{type:Schema.Types.ObjectId,required:true}},{timestamps:true});
const accountingSchema=new Schema({orderId:{type:Schema.Types.ObjectId,required:true,unique:true},cogs:{type:Number,required:true,min:0},courier:{type:Number,required:true,min:0},fees:{type:Number,required:true,min:0},tax:{type:Number,required:true,min:0},refund:{type:Number,required:true,min:0},updatedBy:{type:Schema.Types.ObjectId,required:true}},{timestamps:true});
type SupplierRecord=InferSchemaType<typeof supplierSchema>;
type AccountingRecord=InferSchemaType<typeof accountingSchema>;
export const Supplier:Model<SupplierRecord>=(mongoose.models.Supplier as Model<SupplierRecord>)||mongoose.model("Supplier",supplierSchema);
export const Accounting:Model<AccountingRecord>=(mongoose.models.Accounting as Model<AccountingRecord>)||mongoose.model("Accounting",accountingSchema);
