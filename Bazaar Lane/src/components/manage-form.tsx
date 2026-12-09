"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function ManageForm({endpoint,action,id,label,children,editOnCreate=false}:{endpoint:"seller"|"admin"|"reviews"|"returns"|"addresses";action:string;id?:string;label:string;children?:React.ReactNode;editOnCreate?:boolean}) {
  const router=useRouter();
  const [status,setStatus]=useState({busy:false,error:"",success:""});
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget,(event.nativeEvent as SubmitEvent).submitter);
    setStatus({busy:true,error:"",success:""});
    try {
      const response=await fetch("/api/"+endpoint,{method:"POST",body:data});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error);
      setStatus({busy:false,error:"",success:"Saved."});
      if(editOnCreate&&result.productId) router.push("/seller/dashboard/products/"+result.productId);
      router.refresh();
    } catch(error) {setStatus({busy:false,error:error instanceof Error?error.message:"We couldn’t save your changes.",success:""});}
  }
  return <form className="stack admin-form" onSubmit={submit}><input name="action" type="hidden" value={action}/>{id&&<input name="id" type="hidden" value={id}/>}<fieldset disabled={status.busy} className="stack">{children}<button className="button primary" type="submit">{status.busy?"Saving…":label}</button></fieldset>{status.error&&<p className="error-note" role="alert">{status.error}</p>}{status.success&&<p className="notice" role="status">{status.success}</p>}</form>;
}
