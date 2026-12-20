import fs from "node:fs";
import crypto from "node:crypto";
const config=fs.readFileSync(".env.local","utf8");const key=config.match(/^VITE_FIREBASE_API_KEY=(.+)$/m)?.[1].trim();const project=config.match(/^VITE_FIREBASE_PROJECT_ID=(.+)$/m)?.[1].trim();if(!key||project!=="asl-aurora-access")throw Error("Expected Firebase test project configuration missing");
const accounts=[];const evidence=[];const authBase="https://identitytoolkit.googleapis.com/v1/accounts:";const base=`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
async function identity(action,body){const r=await fetch(authBase+action+"?key="+encodeURIComponent(key),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error("Synthetic account action failed");return data;}
async function request(path,user,method="GET",body){return fetch(base+path,{method,headers:{Authorization:"Bearer "+user.idToken,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});}
try{
 for(let i=0;i<2;i++)accounts.push(await identity("signUp",{email:`bookmark-check-${crypto.randomUUID()}@aurora-access.example`,password:crypto.randomUUID()+crypto.randomUUID(),returnSecureToken:true}));
 const [a,b]=accounts;const path=`/users/${a.localId}/bookmarks/synthetic-check`;
 const body={fields:{id:{stringValue:"synthetic-check"},title:{stringValue:"Synthetic reading bookmark"},text:{stringValue:"Plants use sunlight."},position:{integerValue:"7"},updatedAt:{integerValue:String(Date.now())}}};
 for(const [name,r,expected] of [["own bookmark creation",await request(path,a,"PATCH",body),200],["own bookmark read",await request(path,a),200],["other account denied",await request(path,b),403]])evidence.push({check:name,status:r.status,pass:r.status===expected});
 body.fields.position.integerValue="1000";const malformed=await request(path,a,"PATCH",body);evidence.push({check:"out-of-range position rejected",status:malformed.status,pass:malformed.status===403});
 const remove=await request(path,a,"DELETE");evidence.push({check:"own synthetic bookmark cleanup",status:remove.status,pass:remove.ok});
}catch(error){evidence.push({check:"live bookmark verification",pass:false,error:error.message});}
finally{for(const account of accounts){await request(`/users/${account.localId}/bookmarks/synthetic-check`,account,"DELETE");await identity("delete",{idToken:account.idToken});}fs.writeFileSync("docs/LIVE-BOOKMARK-EVIDENCE.json",JSON.stringify({at:new Date().toISOString(),project,evidence},null,2));console.log(JSON.stringify(evidence));if(evidence.some(item=>!item.pass))process.exitCode=1;}
