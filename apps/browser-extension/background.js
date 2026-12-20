async function sendText(tab, mode, destination="/reader", selected="") {
  if(!tab?.id || !/^https?:/.test(tab.url||""))throw Error("Open a readable webpage first.");
  let content;
  if(selected)content={text:selected.trim().slice(0,100000),title:(tab.title||"Selected text").slice(0,120)};
  else {const [capture]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:mode=>{
    const excluded="input,textarea,select,button,form,[contenteditable],[role=textbox],script,style,nav,header,footer,aside,[hidden],[aria-hidden=true]";
    const selection=window.getSelection();
    if(mode==="selected"){
      const anchor=selection?.anchorNode;const focus=selection?.focusNode;
      const element=n=>n?.nodeType===1?n:n?.parentElement;
      if(element(anchor)?.closest(excluded)||element(focus)?.closest(excluded))return {text:"",title:""};
      return {text:(selection?.toString()||"").trim().slice(0,100000),title:document.title.slice(0,120)};
    }
    const root=document.querySelector("article,main,[role=main]")||document.body;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let text="";let node;
    while((node=walker.nextNode())&&text.length<100000){const parent=node.parentElement;if(!parent||parent.closest(excluded))continue;const style=getComputedStyle(parent);if(style.display==="none"||style.visibility==="hidden"||!parent.getClientRects().length)continue;const value=node.textContent?.trim();if(value)text+=value+"\n";}
    return {text:text.trim().slice(0,100000),title:document.title.slice(0,120)};
  },args:[mode]});content=capture.result;}
  if(!content?.text)throw Error("Select readable text first.");
  const token=crypto.randomUUID();const target=await chrome.tabs.create({url:"https://aurora-access.pages.dev"+destination+"#aurora-import="+token,active:false});
  await chrome.storage.session.set({[token]:{...content,destination,tabId:target.id,expires:Date.now()+60000}});
}
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  if(sender.id!==chrome.runtime.id)return;
  (async()=>{
    if(message.type==="capture"&&sender.url===chrome.runtime.getURL("popup.html")&&["selected","page"].includes(message.mode)){const [tab]=await chrome.tabs.query({active:true,currentWindow:true});await sendText(tab,message.mode);sendResponse({ok:true});}
    else if(message.type==="claim"&&typeof message.token==="string"&&/^[a-f0-9-]{36}$/.test(message.token)&&sender.tab?.id&&new URL(sender.url).origin==="https://aurora-access.pages.dev"){
      const pending=(await chrome.storage.session.get(message.token))[message.token];
      if(!pending||pending.tabId!==sender.tab.id||pending.expires<Date.now()){sendResponse({error:"Transfer expired. Send the text again."});return;}
      await chrome.storage.session.remove(message.token);sendResponse({text:pending.text,title:pending.title,destination:pending.destination||"/reader"});
    }else sendResponse({error:"Unsupported request."});
  })().catch(()=>sendResponse({error:"The page could not be transferred. Try selecting text or use Reader’s file input."}));return true;
});
async function cleanupExpiredTransfers(){const items=await chrome.storage.session.get(null);const expired=Object.entries(items).filter(([,value])=>value.expires<Date.now()).map(([key])=>key);if(expired.length)await chrome.storage.session.remove(expired);}
chrome.tabs.onRemoved.addListener(async tabId=>{const items=await chrome.storage.session.get(null);const expired=Object.entries(items).filter(([,value])=>value.tabId===tabId||value.expires<Date.now()).map(([key])=>key);if(expired.length)await chrome.storage.session.remove(expired);});
chrome.runtime.onInstalled.addListener(()=>{chrome.alarms.create("expire-transfers",{periodInMinutes:1});chrome.contextMenus.removeAll(()=>{for(const [id,title]of [["/reader","Read selected text with Aurora"],["/simplify","Simplify selected text with Aurora"],["/translate","Translate selected text with Aurora"]])chrome.contextMenus.create({id,title,contexts:["selection"]});});});
chrome.runtime.onStartup.addListener(()=>chrome.alarms.create("expire-transfers",{periodInMinutes:1}));
chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name==="expire-transfers")void cleanupExpiredTransfers();});
chrome.contextMenus.onClicked.addListener((info,tab)=>{if(info.editable||!["/reader","/simplify","/translate"].includes(String(info.menuItemId)))return;void sendText(tab,"selected",String(info.menuItemId),info.selectionText||"").catch(()=>{});});
