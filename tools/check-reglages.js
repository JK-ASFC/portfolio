// enregistrement d'un réglage : ligne absente => création ; ligne présente => simple mise à jour ; valeurs du site filtrées
const fs=require("fs"),assert=require("assert"),vm=require("vm");
const calls=[];let absent=true;const mem={"leone.site":JSON.stringify({whatsappUrl:"javascript:alert(1)",laundryUrl:"https://ok.test/a",secretSanta:true})};
const window={LEONE_CONFIG:{supabaseUrl:"https://x.supabase.co",supabaseAnonKey:"k",whatsappUrl:"W",laundryUrl:"L"},addEventListener(){}};
const ls={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v},removeItem(){}};
const ctx={window,localStorage:ls,sessionStorage:ls,document:{createElement:()=>({}),head:{appendChild(){}},addEventListener(){}},navigator:{},location:{hash:"",search:""},console,setTimeout,setInterval(){},URL,crypto:require("crypto").webcrypto,TextEncoder,
 fetch:async(u,o={})=>{calls.push(o.method||"GET");return{ok:true,status:200,text:async()=>o.method==="PATCH"&&absent?"[]":'[{"key":"site"}]'}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync("js/store.js","utf8"),ctx);
const S=window.Store,cfg=window.LEONE_CONFIG;
(async()=>{
 assert.equal(cfg.whatsappUrl,"W");assert.equal(cfg.laundryUrl,"https://ok.test/a");assert.equal(cfg.secretSanta,true);
 const w=()=>calls.splice(0).filter(m=>m!=="GET").join();
 await S.saveSetting("site",{});assert.equal(w(),"PATCH,POST");absent=false;await S.saveSetting("site",{});assert.equal(w(),"PATCH");
 await assert.rejects(S.saveSite({whatsappUrl:"http://x",instagramGroupUrl:"",laundryUrl:"",creatorInstagram:"",publisherName:"",contactEmail:""}));assert.equal(w(),"");
 console.log("réglages OK");
})().catch(e=>{console.error(e);process.exit(1)});
