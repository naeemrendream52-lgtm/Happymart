import { currentAccount } from "@/lib/auth";
import { db } from "@/lib/db";

function csvCell(value:string|number) {
  const text=String(value);
  // Spreadsheet apps can interpret user-entered text as a formula.
  const literal=typeof value==="string"&&/^(\s*[=+@-]|[\t\r\n])/.test(text)?"'"+text:text;
  return '"'+literal.replaceAll('"','""')+'"';
}

export async function GET() {
  const account=await currentAccount();
  if(account?.role!=="seller"||!account.sellerId||account.seller?.status!=="approved") {
    return new Response("Approved seller access is required.",{status:403});
  }
  const inventory=await db.variant.findMany({
    where:{product:{sellerId:account.sellerId}},
    select:{id:true,label:true,price:true,stock:true,product:{select:{name:true,active:true}}},
    orderBy:[{product:{name:"asc"}},{label:"asc"},{id:"asc"}],
  });
  const headings=["Product","Variant","Variant ID","Price (PKR)","Stock","Listing"];
  const rows=inventory.map(row=>[row.product.name,row.label,row.id,row.price,row.stock,row.product.active?"Listed":"Hidden"]);
  const text=[headings,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n");
  return new Response("\ufeff"+text+"\r\n",{headers:{
    "Content-Type":"text/csv; charset=utf-8",
    "Content-Disposition":'attachment; filename="bazaar-lane-inventory.csv"',
    "Cache-Control":"private, no-store",
    "X-Content-Type-Options":"nosniff",
  }});
}
