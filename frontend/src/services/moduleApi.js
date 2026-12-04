const base=import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
export async function request(path, options={}) {const r=await fetch(base+path,options);if(!r.ok)throw Error(`Request failed (${r.status})`);return r.json();}
export const modelUrl=p=>p?new URL(p,base).href:null;
export async function generate(image,signal){const body=new FormData();body.append('image',image);return request('/api/generate',{method:'POST',body,signal});}
export const status=(id,signal)=>request('/api/status/'+encodeURIComponent(id),{signal});
