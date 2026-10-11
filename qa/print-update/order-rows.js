  async function orderRows(rows,mode) {
    const snapshots=new Map(), groupMeta=new Map();
    for(const c of new Set(rows.map(r=>r.company))){
      const invoices=await DAYWALKER.data.invoices(c).all();
      snapshots.set(c,new Map(invoices.map(x=>[String(x.invoiceNo),x])));
    }
    if(DAYWALKER.data.groups?.list)for(const g of await DAYWALKER.data.groups.list())groupMeta.set(g.company+'|'+g.id,g);
    const buckets=new Map();
    rows.forEach((row,index)=>{
      const kind=row.type||(mode==='vouchers'?'voucher':'invoice'),raw=row.raw||{},link=raw._daywalkerLink;
      const inv=kind==='invoice'?(snapshots.get(row.company).get(String(row.no))||raw):link&&link.company===row.company?snapshots.get(row.company).get(String(link.invoiceNo)):null;
      const batch=String(inv?.generatedBatchId||row.batch||raw.generatedBatchId||link?.generatedBatchId||'');
      const key=row.company+'|'+(batch||'manual'),meta=groupMeta.get(row.company+'|'+batch);
      const stamp=meta?.createdAt||inv?.generatedAt||(/BATCH-(\d+)/.test(batch)?Number(batch.match(/BATCH-(\d+)/)[1]):null);
      const time=typeof stamp==='number'?stamp:Date.parse(stamp||'');
      if(!buckets.has(key))buckets.set(key,{key,company:row.company,batch,time:Number.isFinite(time)?time:Infinity,index,rows:[]});
      const bucket=buckets.get(key);if(Number.isFinite(time))bucket.time=Math.min(bucket.time,time);
      bucket.rows.push({row,kind,no:kind==='voucher'&&inv?String(inv.invoiceNo):String(row.no||''),index});
    });
    const companyRank={binkhamash:0,dorar:1,hail:2};
    return [...buckets.values()].sort((a,b)=>a.time-b.time||(companyRank[a.company]??99)-(companyRank[b.company]??99)||a.batch.localeCompare(b.batch,undefined,{numeric:true})||a.index-b.index).flatMap(g=>g.rows.sort((a,b)=>(a.kind===b.kind?0:a.kind==='invoice'?-1:1)||a.no.localeCompare(b.no,'en',{numeric:true})||a.index-b.index).map(x=>x.row));
  }
