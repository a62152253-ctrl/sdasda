(()=>{
  const nativeFetch=window.fetch.bind(window);
  const mapApi=input=>{
    try{
      const raw=input instanceof Request?input.url:String(input);
      const u=new URL(raw,location.href);
      if(u.origin===location.origin&&u.pathname.startsWith('/__swith/')){
        const logical=u.pathname+u.search;
        const mapped=`/swith-api.php?route=${encodeURIComponent(logical)}`;
        if(input instanceof Request)return new Request(mapped,input);
        return mapped;
      }
    }catch{}
    return input;
  };
  window.fetch=(input,init)=>nativeFetch(mapApi(input),init);
  document.addEventListener('click',e=>{
    const a=e.target?.closest?.('a[href]');if(!a||a.target||e.defaultPrevented)return;
    try{
      const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;
      if(u.pathname.startsWith('/repository/')){
        e.preventDefault();location.assign(`/repositories/?repository=${encodeURIComponent(u.pathname.slice('/repository/'.length))}`);return;
      }
    }catch{}
  },true);
})();
