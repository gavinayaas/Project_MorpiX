import {create} from 'zustand';export const useScene=create(set=>({modelUrl:null,jobId:null,setModel:(modelUrl,jobId=null)=>set({modelUrl,jobId})}));
