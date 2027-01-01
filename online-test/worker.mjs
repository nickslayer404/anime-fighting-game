import { DurableObject } from "cloudflare:workers";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function code() {
  return [...crypto.getRandomValues(new Uint8Array(8))].map(n=>alphabet[n%32]).join("");
}
const error = (status, message) => new Response(message, {status});
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket") return error(404,"Unknown endpoint");
    if (req.headers.get("Origin") !== url.origin) return error(403,"Wrong origin");
    const host = url.pathname === "/host";
    if (!host && !/^\/join\/[A-HJ-NP-Z2-9]{8}$/.test(url.pathname)) return error(400,"Invalid code");
    const id = host ? code() : url.pathname.slice(6);
    const stub = env.ROOMS.get(env.ROOMS.idFromName(id));
    return stub.fetch("https://room/" + (host ? "host/" : "join/") + id, {headers:req.headers});
  }
};

export class Room extends DurableObject {
  fetch(req) {
    const [,mode,id] = new URL(req.url).pathname.split("/");
    const peers = this.ctx.getWebSockets().filter(s=>s.readyState===1);
    const host = mode === "host";
    if (host && peers.length) return error(409,"Collision");
    if (!host && !peers.some(s=>s.deserializeAttachment().seat===1)) return error(404,"Room expired");
    if (!host && peers.length>=2) return error(409,"Full");
    const [client,socket] = Object.values(new WebSocketPair());
    const seat = host ? 1 : 2;
    this.ctx.acceptWebSocket(socket);
    socket.serializeAttachment({seat,ready:false,epoch:Date.now(),count:0});
    socket.send(JSON.stringify({type:"welcome",seat,id}));
    this.broadcast({type:"lobby",seats:peers.length+1});
    return new Response(null,{status:101,webSocket:client});
  }
  broadcast(data) {
    for(const s of this.ctx.getWebSockets()) if(s.readyState===1) s.send(JSON.stringify(data));
  }
  webSocketMessage(socket,raw) {
    if(typeof raw!=="string"||raw.length>100) return socket.close(1008,"Invalid data");
    const a=socket.deserializeAttachment();
    if(Date.now()-a.epoch>=1000){a.epoch=Date.now();a.count=0;}
    if(++a.count>35) return socket.close(1008,"Rate");
    socket.serializeAttachment(a);
    const peers=this.ctx.getWebSockets().filter(s=>s.readyState===1);
    if(raw==="ping") return socket.send('{"type":"pong"}');
    if(peers.length!==2) return;
    if(raw==="ready"&&!a.ready){
      a.ready=true;socket.serializeAttachment(a);
      this.broadcast({type:"ready",seat:a.seat});
      if(peers.every(s=>s.deserializeAttachment().ready)) this.broadcast({type:"start"});
    } else if(["left","right","punch","kick","block"].includes(raw)&&peers.every(s=>s.deserializeAttachment().ready)){
      this.broadcast({type:"action",seat:a.seat,action:raw});
    }
  }
  leave(socket) {
    const a=socket.deserializeAttachment();
    if(!a)return;
    for(const s of this.ctx.getWebSockets()){
      if(s===socket||s.readyState!==1)continue;
      if(a.seat===1)s.close(1000,"Host left");
      else {
        const peer=s.deserializeAttachment();peer.ready=false;s.serializeAttachment(peer);
        s.send('{"type":"lobby","seats":1}');
      }
    }
  }
  webSocketClose(socket){this.leave(socket);socket.close(1000,"Room closed");}
  webSocketError(socket){this.leave(socket);socket.close(1011,"Disconnected");}
}
