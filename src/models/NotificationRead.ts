import "server-only";
import mongoose, { Schema,type Model,type InferSchemaType } from "mongoose";
const schema=new Schema({userId:{type:Schema.Types.ObjectId,required:true,index:true},eventKey:{type:String,required:true,maxlength:220},readAt:{type:Date,default:Date.now}},{versionKey:false});
schema.index({userId:1,eventKey:1},{unique:true});
type ReadRecord=InferSchemaType<typeof schema>;
export const NotificationRead:Model<ReadRecord>=(mongoose.models.NotificationRead as Model<ReadRecord> | undefined)||mongoose.model<ReadRecord>("NotificationRead",schema);
