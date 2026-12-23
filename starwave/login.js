document.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  const button=document.querySelector('button');
  button.disabled=true;
  try{
    const r=await fetch('/starwave/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:document.querySelector('input').value})});
    if(!r.ok)throw Error((await r.json()).error);
    location.reload();
  }catch(error){document.querySelector('p').textContent=error.message;button.disabled=false}
}
