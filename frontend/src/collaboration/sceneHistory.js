export const initialRoom = {participants:{},cursors:{},presenter:null,requests:[],poll:null,history:[]};
export function reduceRoom(state,event){
 if(!event || typeof event.type!=='string' || typeof event.actor!=='string')return state;
 const {type,actor,payload:p={}}=event; let next=state;
 switch(type){
 case 'participant.join': next={...state,participants:{...state.participants,[actor]:{name:String(p.name||actor).slice(0,60)}}};break;
 case 'participant.leave': {const participants={...state.participants},cursors={...state.cursors};delete participants[actor];delete cursors[actor];next={...state,participants,cursors,presenter:state.presenter===actor?null:state.presenter};break;}
 case 'cursor.move': if(Number.isFinite(p.x)&&Number.isFinite(p.y))return {...state,cursors:{...state.cursors,[actor]:{x:Math.max(0,Math.min(1,p.x)),y:Math.max(0,Math.min(1,p.y))}}};return state;
 case 'presenter.start': if(!state.presenter)next={...state,presenter:actor};break;
 case 'presenter.request': next={...state,requests:[...new Set([...state.requests,actor])]};break;
 case 'presenter.handoff': if(state.presenter===actor&&state.participants[p.target])next={...state,presenter:p.target,requests:state.requests.filter(x=>x!==p.target)};break;
 case 'presenter.stop': if(state.presenter===actor)next={...state,presenter:null};break;
 case 'vote.open': if(state.presenter===actor&&typeof p.question==='string')next={...state,poll:{id:event.id,question:p.question.slice(0,200),votes:{},open:true}};break;
 case 'vote.cast': if(state.poll?.open&&p.pollId===state.poll.id&&['yes','no'].includes(p.choice))next={...state,poll:{...state.poll,votes:{...state.poll.votes,[actor]:p.choice}}};break;
 case 'vote.close': if(state.presenter===actor&&state.poll)next={...state,poll:{...state.poll,open:false}};break;
 case 'scene.transform':case 'scene.material':case 'scene.lighting':case 'annotation.add':case 'measurement.add':case 'drawing.add': if(!state.presenter||state.presenter===actor)next=state;else return state;break;
 default:return state;
 }
 return {...next,history:[...state.history,{id:event.id,type,actor,payload:p,time:event.time}].slice(-200)};
}
