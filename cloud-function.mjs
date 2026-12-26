import {getStore} from '@netlify/blobs';
import {api} from '../../api.mjs';

export default async function handler(request,context){
  try {
    const db=getStore({name:'study-desk-v1',consistency:'strong'});
    const storage={
      async read(key){
        const entry=await db.getWithMetadata(key,{type:'json',consistency:'strong'});
        return entry ? {value:entry.data,tag:entry.etag} : null;
      },
      async write(key,value,tag){
        const condition=tag===undefined ? {onlyIfNew:true} : {onlyIfMatch:tag};
        return (await db.setJSON(key,value,condition)).modified;
      }
    };
    return await api(request,storage,context.ip);
  }catch(e){
    return Response.json({error:'同步服务暂时不可用，请稍后重试。'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
}
export const config = {path:"/api/*"};
