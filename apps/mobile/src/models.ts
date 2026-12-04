export type Person={about?:string;username?:string;avatar_path?:string;id:string;display_name:string;account_type:'worker'|'employer'|'customer';city:string;skills:string[];headline:string;experience_years?:number|null;rate_amount?:number|null;rate_unit?:'day'|'job';daily_rate?:number;available:boolean};
export type Work={id:string;author_id:string;body:string;trade_tag?:string;media_path?:string|null;media_type?:string|null;visibility:string;created_at:string};
export type Connection={id:string;requester:string;recipient:string;status:string};
export const demoPeople:Person[]=[
 {id:'demo-worker',display_name:'Demo electrician',account_type:'worker',city:'Andheri, Mumbai',skills:['Electrician'],headline:'Electrician',experience_years:5,rate_amount:900,rate_unit:'day',available:true},
 {id:'demo-plumber',display_name:'Demo plumber',account_type:'worker',city:'Pune',skills:['Plumber'],headline:'Plumber',available:true},
 {id:'demo-contractor',display_name:'Demo crew',account_type:'employer',city:'Mumbai',skills:['Electrician'],headline:'Contractor',available:true}
];
