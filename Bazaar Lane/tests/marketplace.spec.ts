import { expect,test,type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
const db=new PrismaClient();
let reference="";
let receipt="";
async function signIn(page:Page,email:string,password="BazaarDemo!26") {
  await page.goto("/account");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
}
test.afterAll(async()=>{await db.$disconnect();});
test.describe.serial("marketplace buyer and seller",()=>{
  test("guest places a two-seller order and views both shipments",async({page,browser})=>{
    await page.goto("/");
    await page.getByRole("searchbox",{name:"Search products, brands and sellers"}).fill("studio anc");
    await page.getByRole("button",{name:"Search",exact:true}).click();
    await expect(page).toHaveURL(/q=studio/);
    await page.getByRole("heading",{name:"Studio ANC Headphones"}).getByRole("link").click();
    await page.getByRole("radio",{name:"Sand"}).check();
    await page.getByLabel("Delivery city").selectOption("Lahore");
    await expect(page.getByText("2–3 business days", {exact:false})).toBeVisible();
    await page.getByRole("button",{name:"Add to cart"}).click();
    await expect(page.getByText("Added to your cart.",{exact:false})).toBeVisible();
    await page.getByRole("searchbox",{name:"Search products, brands and sellers"}).fill("Pocket Supply");
    await page.getByRole("button",{name:"Search",exact:true}).click();
    await page.getByRole("heading",{name:"Magnetic Power Bank"}).getByRole("link").click();
    await page.getByRole("button",{name:"Add to cart"}).click();
    await page.getByRole("link",{name:"Cart, 2 items"}).click();
    await page.reload();
    await expect(page.getByRole("heading",{name:"Audio Avenue"})).toBeVisible();
    await expect(page.getByRole("heading",{name:"Pocket Supply"})).toBeVisible();
    await expect(page.getByLabel("Delivery city")).toHaveValue("Lahore");
    await page.getByLabel("Voucher code").fill("invalid");
    await page.getByRole("button",{name:"Apply",exact:true}).click();
    await expect(page.getByRole("alert").filter({hasText:"This voucher is unavailable or has expired."})).toBeVisible();
    await page.getByLabel("Voucher code").fill("LANE500");
    await page.getByRole("button",{name:"Apply",exact:true}).click();
    await expect(page.getByText("−Rs. 500")).toBeVisible();
    await page.getByRole("link",{name:"Go to checkout"}).click();
    await page.getByLabel("Full name").fill("Demo Shopper");
    await page.getByLabel("Email address").fill("guest@example.test");
    await page.getByLabel("Phone number").fill("03001234567");
    await page.getByLabel("Street address").fill("12 Lane Street, Gulberg");
    await expect(page.getByRole("radio",{name:"Cash on delivery"})).toBeChecked();
    await page.getByRole("button",{name:"Place cash-on-delivery order"}).click();
    await expect(page.getByRole("heading",{name:"Order received"})).toBeVisible();
    const order=new URL(page.url());
    reference=order.pathname.split("/").at(-1)!;receipt=order.pathname+order.search;
    expect(reference).toMatch(/^BL-/);
    await expect(page.getByRole("heading",{name:"Audio Avenue"})).toBeVisible();
    await expect(page.getByRole("heading",{name:"Pocket Supply"})).toBeVisible();
    await expect(page.getByText("Placed",{exact:true})).toHaveCount(2);
    await expect(page.getByText("Due on delivery",{exact:true})).toBeVisible();
    const other=await browser.newPage();
    await other.goto(order.pathname);
    await expect(other.getByRole("heading",{name:"Page unavailable"})).toBeVisible();
    await other.close();
  });
  test("seller updates own stock and fulfillment and cannot edit a foreign product or shipment",async({page})=>{
    expect(reference).toBeTruthy();
    const order=await db.order.findUniqueOrThrow({where:{reference},include:{shipments:{include:{seller:true}}}});
    const own=await db.product.findUniqueOrThrow({where:{slug:"studio-anc-headphones"},include:{variants:true}});
    const foreign=await db.product.findUniqueOrThrow({where:{slug:"magnetic-power-bank"},include:{variants:true}});
    const foreignShipment=order.shipments.find(shipment=>shipment.seller.slug==="pocket-supply")!;
    await signIn(page,"seller1@bazaar.test");
    await expect(page.getByRole("heading",{name:"Seller dashboard"})).toBeVisible();
    await expect(page.getByText("Pocket Supply",{exact:true})).toHaveCount(0);
    await page.getByLabel("Shipment status").selectOption("Packed");
    await page.getByRole("button",{name:"Update fulfillment"}).click();
    await expect(page.getByRole("status").filter({hasText:"Saved."})).toBeVisible();
    await page.getByRole("link",{name:"Edit Studio ANC Headphones"}).click();
    const variant=own.variants.find(item=>item.label==="Graphite")!;
    const form=page.locator("form").filter({has:page.getByRole("button",{name:"Save Graphite stock"})});
    await form.getByLabel("Stock").fill("28");
    await form.getByRole("button",{name:"Save Graphite stock"}).click();
    await expect(form.getByRole("status")).toHaveText("Saved.");
    expect((await db.variant.findUniqueOrThrow({where:{id:variant.id}})).stock).toBe(28);
    const productEdit=await page.request.post("/api/seller",{form:{action:"product",id:foreign.id,name:"Unauthorized edit",brand:foreign.brand,description:foreign.description,categoryId:foreign.categoryId,active:"on"}});
    expect(productEdit.status()).toBe(403);
    const stockEdit=await page.request.post("/api/seller",{form:{action:"stock",id:foreign.variants[0].id,stock:"99",price:"999"}});
    expect(stockEdit.status()).toBe(403);
    const shipmentEdit=await page.request.post("/api/seller",{form:{action:"fulfillment",id:foreignShipment.id,status:"Packed"}});
    expect(shipmentEdit.status()).toBe(403);
    expect((await page.request.post("/api/admin",{form:{action:"seller",id:foreign.sellerId,status:"suspended"}})).status()).toBe(403);
    await page.goto("/seller/dashboard/products/"+foreign.id);
    await expect(page.getByRole("heading",{name:"Page unavailable"})).toBeVisible();
    await page.goto(receipt);
    await expect(page.getByText("Packed",{exact:true})).toBeVisible();
    await expect(page.getByText("Placed",{exact:true})).toBeVisible();
  });
  test("sellers add tracking and admin reconciles only after both parcels arrive",async({page,browser})=>{
    const order=await db.order.findUniqueOrThrow({where:{reference},include:{shipments:{include:{seller:true}}}});
    const audio=order.shipments.find(shipment=>shipment.seller.slug==="audio-avenue")!;
    const pocket=order.shipments.find(shipment=>shipment.seller.slug==="pocket-supply")!;
    const form={action:"reconcile-cod",id:order.id,amount:String(order.total),reference:"COURIER-2026-105"};
    await signIn(page,"admin@bazaar.test");
    await page.getByRole("link",{name:"COD reconciliation"}).click();
    await page.getByLabel("View",{exact:true}).selectOption("awaiting");
    await page.getByRole("button",{name:"Filter orders"}).click();
    await expect(page.getByRole("article",{name:order.reference})).toBeVisible();
    expect((await page.request.post("/api/admin",{form})).status()).toBe(409);

    const firstSeller=await browser.newPage();
    try {
      await signIn(firstSeller,"seller1@bazaar.test");
      const shipment=firstSeller.getByRole("article").filter({has:firstSeller.getByRole("heading",{name:reference})});
      await shipment.getByLabel("Shipment status").selectOption("Shipped");
      await shipment.getByRole("button",{name:"Update fulfillment"}).click();
      await expect(shipment.getByRole("alert")).toContainText("Enter a courier name and a tracking number");
      await shipment.getByLabel("Courier name").fill("Demo Express");
      await shipment.getByLabel("Tracking number").fill("DE-2468");
      await shipment.getByRole("button",{name:"Update fulfillment"}).click();
      await expect(shipment.getByText("DE-2468",{exact:true})).toBeVisible();
      expect((await firstSeller.request.post("/api/admin",{form})).status()).toBe(403);
      const delivered=await firstSeller.request.post("/api/seller",{form:{action:"fulfillment",id:audio.id,status:"Delivered"}});
      expect(delivered.ok()).toBeTruthy();
    } finally { await firstSeller.close(); }
    expect((await page.request.post("/api/admin",{form})).status()).toBe(409);

    const secondSeller=await browser.newPage();
    try {
      await signIn(secondSeller,"seller2@bazaar.test");
      await expect(secondSeller).toHaveURL(/seller\/dashboard/);
      for(const status of ["Packed","Shipped","Delivered"]) {
        const response=await secondSeller.request.post("/api/seller",{form:{action:"fulfillment",id:pocket.id,status,courier:"Second Courier",trackingCode:"SC-9753"}});
        expect(response.ok()).toBeTruthy();
      }
    } finally { await secondSeller.close(); }

    await page.goto("/admin/cod");
    const candidate=page.getByRole("article",{name:reference});
    await candidate.getByText("Record cash collection",{exact:true}).click();
    await candidate.getByLabel("Collected amount in PKR").fill(String(order.total-1));
    await candidate.getByLabel("Courier settlement reference").fill(form.reference);
    await candidate.getByRole("button",{name:"Confirm collection"}).click();
    await expect(candidate.getByRole("alert")).toContainText("must match the order total");
    await candidate.getByLabel("Collected amount in PKR").fill(form.amount);
    await candidate.getByRole("button",{name:"Confirm collection"}).click();
    await expect(candidate).toHaveCount(0);
    expect((await page.request.post("/api/admin",{form})).ok()).toBeTruthy();
    expect((await page.request.post("/api/admin",{form:{...form,reference:"COURIER-2026-106"}})).status()).toBe(409);
    await page.getByLabel("View",{exact:true}).selectOption("collected");
    await page.getByRole("button",{name:"Filter orders"}).click();
    await expect(candidate.getByText(form.reference,{exact:true})).toBeVisible();
    const record=await db.codReconciliation.findUniqueOrThrow({where:{orderId:order.id},include:{recordedBy:true}});
    expect(record.recordedBy.email).toBe("admin@bazaar.test");
    expect(record.amount).toBe(order.total);

    await page.goto(receipt);
    await expect(page.getByText("DE-2468",{exact:true})).toBeVisible();
    await expect(page.getByText("SC-9753",{exact:true})).toBeVisible();
    await expect(page.locator('[aria-current="step"]').filter({hasText:"Delivered to you"})).toHaveCount(2);
    await expect(page.getByText("Collected",{exact:true})).toBeVisible();
    await expect(page.getByText(form.reference,{exact:true})).toHaveCount(0);
  });
});
test("retrying the same checkout creates one order and reserves stock once",async({request})=>{
  const product=await db.product.findUniqueOrThrow({where:{slug:"glazed-stoneware-mug"},include:{variants:true}});
  const variant=product.variants.find(row=>row.stock>0)!;
  const lines=[{id:variant.id,quantity:2}],city="Karachi";
  const quote=await (await request.post("/api/quote",{data:{lines,city}})).json();
  const key=randomUUID();
  const data={lines,city,key,expectedTotal:quote.total,name:"Repeat Shopper",email:"repeat@example.test",phone:"03001234567",address:"12 Lane Street, Karachi",method:"cod"};
  const [a,b]=await Promise.all([request.post("/api/checkout",{data}),request.post("/api/checkout",{data})]);
  expect(a.ok()).toBeTruthy();
  expect(b.ok()).toBeTruthy();
  const first=await a.json(),second=await b.json();
  expect(first.url.split("?")[0]).toEqual(second.url.split("?")[0]);
  expect(await db.order.count({where:{checkoutKey:key}})).toBe(1);
  expect((await db.variant.findUniqueOrThrow({where:{id:variant.id}})).stock).toBe(variant.stock-2);
});
test("buy now preserves the cart and unavailable variants cannot be purchased",async({page})=>{
  await page.goto("/cart");
  await page.getByRole("button",{name:"Try a single-seller cart"}).click();
  await expect(page.getByRole("link",{name:"Cart, 1 items"})).toBeVisible();
  await page.goto("/product/pocket-bluetooth-speaker");
  await page.getByRole("radio",{name:"Sand · sold out"}).check();
  await expect(page.getByRole("button",{name:"Add to cart"})).toBeDisabled();
  await expect(page.getByRole("button",{name:"Buy now"})).toBeDisabled();
  await page.getByRole("radio",{name:"Graphite"}).check();
  await page.getByRole("button",{name:"Buy now"}).click();
  await expect(page).toHaveURL(/checkout\?buy=1/);
  await expect(page.getByRole("heading",{name:"Order summary"})).toBeVisible();
  await expect(page.getByText("Pocket Bluetooth Speaker",{exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:"Cart, 1 items"})).toBeVisible();
});
test("admin edits categories, approves sellers and manages promotions",async({page})=>{
  await signIn(page,"admin@bazaar.test");
  await expect(page.getByRole("heading",{name:"Admin dashboard"})).toBeVisible();
  const add=page.locator("details").filter({has:page.getByText("Add category",{exact:true})});
  await add.locator("summary").click();
  await add.getByLabel("Name",{exact:true}).fill("Playwright category");
  await add.getByRole("button",{name:"Create category"}).click();
  await expect(add.getByRole("status")).toHaveText("Saved.");
  const created=await db.category.findUniqueOrThrow({where:{slug:"playwright-category"}});
  expect((await page.request.post("/api/admin",{form:{action:"category",id:created.id,name:created.name,slug:created.slug}})).ok()).toBeTruthy();
  const seller=await db.seller.findUniqueOrThrow({where:{slug:"pocket-supply"}});
  for(const status of ["suspended","approved"]) expect((await page.request.post("/api/admin",{form:{action:"seller",id:seller.id,status}})).ok()).toBeTruthy();
  const product=await db.product.findUniqueOrThrow({where:{slug:"quiet-wireless-keyboard"}});
  expect((await page.request.post("/api/admin",{form:{action:"deal",id:product.id,dealPercent:"18",dealStart:"2026-12-01T09:00",dealEnd:"2031-12-01T09:00"}})).ok()).toBeTruthy();
  expect((await db.product.findUniqueOrThrow({where:{id:product.id}})).dealPercent).toBe(18);
  expect((await page.request.post("/api/admin",{form:{action:"voucher",id:"LANE500",code:"LANE500",amount:"500",minSubtotal:"3000",startsAt:"2026-12-01T09:00",endsAt:"2031-12-01T09:00",active:"on"}})).ok()).toBeTruthy();
});
test("wishlist and recently viewed persist and reflect catalog availability",async({page})=>{
  const speaker=await db.product.findUniqueOrThrow({where:{slug:"pocket-bluetooth-speaker"}});
  const headphone=await db.product.findUniqueOrThrow({where:{slug:"studio-anc-headphones"}});
  await page.setViewportSize({width:375,height:850});
  await page.goto("/wishlist");
  await expect(page.getByRole("heading",{name:"Your wishlist is empty"})).toBeVisible();
  await page.goto("/shop?q=pocket+bluetooth+speaker");
  const saveSpeaker=page.getByRole("button",{name:speaker.name+" wishlist"});
  await saveSpeaker.focus();
  await page.keyboard.press("Space");
  await expect(saveSpeaker).toHaveAttribute("aria-pressed","true");
  const searchResult=page.getByRole("heading",{name:speaker.name});
  await searchResult.getByRole("link").click();
  await expect(page.getByRole("heading",{name:speaker.name,level:1})).toBeVisible();
  await expect(saveSpeaker).toHaveAttribute("aria-pressed","true");

  await page.goto("/product/"+headphone.slug);
  const saveHeadphone=page.getByRole("button",{name:headphone.name+" wishlist"});
  await saveHeadphone.click();
  await expect(saveHeadphone).toHaveAttribute("aria-pressed","true");
  await page.getByRole("link",{name:"Wishlist",exact:true}).click();
  await expect(page).toHaveURL(/\/wishlist$/);
  await page.reload();
  await expect(page.getByRole("heading",{name:speaker.name})).toBeVisible();
  await expect(page.getByRole("heading",{name:headphone.name})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);

  try {
    await db.product.update({where:{id:speaker.id},data:{active:false}});
    await page.reload();
    await expect(page.getByText("1 saved product is no longer listed.")).toBeVisible();
    await expect(page.getByRole("heading",{name:speaker.name})).toHaveCount(0);
    await page.getByRole("button",{name:"Remove unavailable items"}).click();
    await expect(page.getByText("1 saved product is no longer listed.")).toHaveCount(0);
  } finally {
    await db.product.update({where:{id:speaker.id},data:{active:speaker.active}});
  }

  await page.getByRole("button",{name:headphone.name+" wishlist"}).click();
  await expect(page.getByRole("heading",{name:"Your wishlist is empty"})).toBeVisible();
  await page.getByRole("link",{name:"Bazaar Lane home"}).first().click();
  const history=page.getByRole("region",{name:"Recently viewed"});
  await expect(history.getByRole("heading",{level:3})).toHaveText([headphone.name,speaker.name]);
  await page.reload();
  await expect(history.getByRole("heading",{level:3})).toHaveText([headphone.name,speaker.name]);
  await history.getByRole("button",{name:"Clear history"}).click();
  await expect(history).toHaveCount(0);
  await page.reload();
  await expect(history).toHaveCount(0);
});
test("compare products on mobile, browse related items and share the public link",async({page,context})=>{
  await page.setViewportSize({width:375,height:850});
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.addInitScript(()=>Object.defineProperty(navigator,"share",{value:undefined,configurable:true}));
  await page.goto("/product/studio-anc-headphones");
  const related=page.getByRole("region",{name:"Related products"});
  await expect(related.getByRole("heading",{level:3}).first()).toBeVisible();
  await expect(related.getByRole("heading",{name:"Studio ANC Headphones",exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"Share",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Product link copied."})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(new URL("/product/studio-anc-headphones",page.url()).href);

  const compareHeadphones=page.getByRole("button",{name:"Compare Studio ANC Headphones",exact:true});
  await compareHeadphones.focus();
  await page.keyboard.press("Space");
  await expect(compareHeadphones).toHaveAttribute("aria-pressed","true");

  const alternatives=related.getByRole("button",{name:/^Compare /});
  for(let i=0;i<3;i++) await alternatives.nth(i).click();
  await alternatives.nth(3).click();
  await expect(related.getByRole("alert")).toHaveText("You can compare up to four products. Remove one to add another.");
  await page.getByRole("link",{name:"Compare, 4 products",exact:true}).click();
  await expect(page).toHaveURL(/\/compare$/);
  await page.reload();

  const table=page.getByRole("table",{name:"Product details compared side by side"});
  await expect(table.getByRole("columnheader")).toHaveCount(5);
  await expect(table.getByRole("link",{name:"Studio ANC Headphones",exact:true})).toBeVisible();
  await expect(table.getByRole("rowheader",{name:"Variants in stock"})).toBeVisible();
  await expect(table.getByRole("rowheader",{name:"Specifications"})).toBeVisible();
  const wrapper=page.getByRole("region",{name:"Scrollable product comparison"});
  expect(await wrapper.evaluate(element=>element.scrollWidth>element.clientWidth)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);

  await table.getByRole("button",{name:"Remove Studio ANC Headphones from comparison"}).click();
  await expect(table.getByRole("columnheader")).toHaveCount(4);
  await page.getByRole("button",{name:"Clear comparison"}).click();
  await expect(page.getByRole("heading",{name:"Choose products to compare"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading",{name:"Choose products to compare"})).toBeVisible();
});
test("verified buyers review delivered products and admins moderate exact revisions",async({page,browser})=>{
  const product=await db.product.findUniqueOrThrow({where:{slug:"studio-anc-headphones"},include:{variants:true}});
  await signIn(page,"buyer@bazaar.test");
  await expect(page.getByRole("heading",{name:"Your account"})).toBeVisible();
  const city="Karachi",lines=[{id:product.variants[0].id,quantity:1}];
  const quote=await (await page.request.post("/api/quote",{data:{lines,city}})).json();
  const placed=await page.request.post("/api/checkout",{data:{key:randomUUID(),lines,city,expectedTotal:quote.total,name:"Review Buyer",email:"buyer@bazaar.test",phone:"03001234567",address:"12 Lane Street, Karachi",method:"cod"}});
  expect(placed.ok()).toBeTruthy();
  const {url}=await placed.json();
  const orderPath=url.split("?")[0];
  const order=await db.order.findUniqueOrThrow({where:{reference:orderPath.split("/").at(-1)},include:{shipments:{include:{items:true}}}});
  const shipment=order.shipments[0];
  const id=shipment.items[0].id;
  const initialComment="Comfortable headphones for calls and music.";
  await page.goto(orderPath);
  await expect(page.getByText("Review for Studio ANC Headphones",{exact:true})).toHaveCount(0);
  expect((await page.request.post("/api/reviews",{form:{id,rating:"5",comment:initialComment}})).status()).toBe(403);
  const seller=await browser.newPage(),admin=await browser.newPage();
  try {
    await signIn(seller,"seller1@bazaar.test");
    await expect(seller).toHaveURL(/seller\/dashboard/);
    for(const status of ["Packed","Shipped","Delivered"]) {
      expect((await seller.request.post("/api/seller",{form:{action:"fulfillment",id:shipment.id,status,courier:"Demo Express",trackingCode:"DE-1515"}})).ok()).toBeTruthy();
    }
    expect((await seller.request.post("/api/reviews",{form:{id,rating:"5",comment:initialComment}})).status()).toBe(403);
    await page.reload();
    await page.getByText("Review for Studio ANC Headphones",{exact:true}).click();
    await page.getByLabel("Rating",{exact:true}).selectOption("5");
    await page.getByLabel("Your review").fill(initialComment);
    await page.getByRole("button",{name:"Submit review"}).click();
    await expect(page.getByText("Edit review for Studio ANC Headphones",{exact:true})).toBeVisible();
    await seller.goto("/product/"+product.slug);
    await expect(seller.getByRole("region",{name:"Customer reviews"}).getByText("No verified reviews yet.")).toBeVisible();

    await signIn(admin,"admin@bazaar.test");
    await admin.getByRole("link",{name:"Review moderation"}).click();
    const moderation=admin.getByRole("article",{name:product.name});
    await expect(moderation.getByText(initialComment)).toBeVisible();
    const pending=await db.productReview.findFirstOrThrow({where:{productId:product.id}});
    expect((await page.request.post("/api/admin",{form:{action:"moderate-review",id:pending.id,revision:String(pending.revision),status:"published"}})).status()).toBe(403);
    await moderation.getByRole("button",{name:"Publish review"}).click();
    await expect(moderation).toHaveCount(0);
    await seller.reload();
    const reviews=seller.getByRole("region",{name:"Customer reviews"});
    await expect(reviews.getByText(initialComment)).toBeVisible();
    await expect(reviews.getByText("1 verified review",{exact:true})).toBeVisible();
    await expect(reviews.getByText("Verified buyer",{exact:true})).toBeVisible();
    await expect(reviews.getByText("Review Buyer",{exact:true})).toHaveCount(0);

    const published=await db.productReview.findUniqueOrThrow({where:{id:pending.id}});
    const updatedComment="Still comfortable after a week of daily use.";
    await page.getByText("Edit review for Studio ANC Headphones",{exact:true}).click();
    await page.getByLabel("Your review").fill(updatedComment);
    await page.getByRole("button",{name:"Submit review"}).click();
    await expect.poll(async()=>(await db.productReview.findUniqueOrThrow({where:{id:pending.id}})).comment).toBe(updatedComment);
    expect(await db.productReview.count({where:{productId:product.id}})).toBe(1);
    expect((await admin.request.post("/api/admin",{form:{action:"moderate-review",id:pending.id,revision:String(published.revision),status:"published"}})).status()).toBe(409);
    await seller.reload();
    await expect(reviews.getByText("No verified reviews yet.")).toBeVisible();
    await admin.reload();
    await moderation.getByRole("button",{name:"Hide review"}).click();
    await expect(moderation).toHaveCount(0);
    await admin.getByRole("link",{name:"Hidden",exact:true}).click();
    await expect(moderation.getByText(updatedComment)).toBeVisible();
  } finally {
    await Promise.all([seller.close(),admin.close()]);
  }
});
test("buyers request partial returns and only the owning seller can process them",async({page,browser})=>{
  const product=await db.product.findUniqueOrThrow({where:{slug:"studio-anc-headphones"},include:{variants:true}});
  await signIn(page,"buyer@bazaar.test");
  await expect(page.getByRole("heading",{name:"Your account"})).toBeVisible();
  const city="Karachi",lines=[{id:product.variants[0].id,quantity:2}];
  const quote=await (await page.request.post("/api/quote",{data:{lines,city}})).json();
  const placed=await page.request.post("/api/checkout",{data:{key:randomUUID(),lines,city,expectedTotal:quote.total,name:"Return Buyer",email:"buyer@bazaar.test",phone:"03001234567",address:"12 Lane Street, Karachi",method:"cod"}});
  expect(placed.ok()).toBeTruthy();
  const {url}=await placed.json();
  const orderPath=String(url).split("?")[0];
  const order=await db.order.findUniqueOrThrow({where:{reference:orderPath.split("/").at(-1)!},include:{shipments:{include:{items:true}}}});
  const shipment=order.shipments[0];
  const id=shipment.items[0].id;
  const form={id,quantity:"1",reason:"damaged",details:"One of the two headphones arrived damaged."};
  expect((await page.request.post("/api/returns",{form})).status()).toBe(403);
  const seller=await browser.newPage(),other=await browser.newPage();
  try {
    await signIn(seller,"seller1@bazaar.test");
    await expect(seller).toHaveURL(/seller\/dashboard/);
    for(const status of ["Packed","Shipped","Delivered"]) {
      const response=await seller.request.post("/api/seller",{form:{action:"fulfillment",id:shipment.id,status,courier:"Demo Express",trackingCode:"DE-2929"}});
      expect(response.ok()).toBeTruthy();
    }
    await page.goto(orderPath);
    await page.getByText("Request return for Studio ANC Headphones",{exact:true}).click();
    await page.getByLabel("Quantity to return").fill(form.quantity);
    await page.getByLabel("Reason for return").selectOption(form.reason);
    await page.getByLabel("Describe the issue").fill(form.details);
    await page.getByRole("button",{name:"Submit return request"}).click();
    const returnSummary=page.getByText("Return status for Studio ANC Headphones",{exact:true});
    await expect(returnSummary).toBeVisible();
    expect((await page.request.post("/api/returns",{form})).ok()).toBeTruthy();
    expect((await page.request.post("/api/returns",{form:{...form,quantity:"2"}})).status()).toBe(409);
    expect((await page.request.post("/api/returns",{form:{...form,quantity:"3"}})).status()).toBe(400);
    const request=await db.returnRequest.findUniqueOrThrow({where:{orderItemId:id}});
    expect(request.quantity).toBe(1);

    await signIn(other,"seller2@bazaar.test");
    await expect(other).toHaveURL(/seller\/dashboard/);
    await other.getByRole("link",{name:"Returns",exact:true}).click();
    await expect(other.getByRole("heading",{name:"No returns in this view"})).toBeVisible();
    const approve={action:"return-status",id:request.id,status:"approved",response:"Please return the parcel to the seller counter."};
    expect((await other.request.post("/api/seller",{form:approve})).status()).toBe(403);
    expect((await seller.request.post("/api/seller",{form:{...approve,status:"received"}})).status()).toBe(409);

    await seller.getByRole("link",{name:"Returns",exact:true}).click();
    const card=seller.getByRole("article",{name:product.name});
    await expect(card.getByText(form.details)).toBeVisible();
    await card.getByLabel("Decision",{exact:true}).selectOption("approved");
    await card.getByLabel("Message to buyer").fill(approve.response);
    await card.getByRole("button",{name:"Save return decision"}).click();
    await expect(card).toHaveCount(0);
    await seller.getByRole("link",{name:"Approved",exact:true}).click();
    await card.getByRole("button",{name:"Mark return received"}).click();
    await expect(card).toHaveCount(0);
    await page.reload();
    await returnSummary.click();
    await expect(page.getByText("Return received",{exact:true})).toBeVisible();
    await expect(page.getByText(approve.response)).toBeVisible();
    expect((await db.order.findUniqueOrThrow({where:{id:order.id}})).paymentStatus).toBe("Due on delivery");
  } finally {
    await Promise.all([seller.close(),other.close()]);
  }
});

test("seller inventory shows low and sold-out stock scoped to the seller",async({page})=>{
  const variant=await db.variant.findFirstOrThrow({where:{label:"Graphite",product:{slug:"studio-anc-headphones"}},include:{product:true}});
  await page.setViewportSize({width:375,height:850});
  await signIn(page,"seller1@bazaar.test");
  await page.getByRole("link",{name:"Inventory",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Seller inventory"})).toBeVisible();
  const exportResponse=await page.request.get("/seller/dashboard/inventory/export");
  expect(exportResponse.ok()).toBeTruthy();
  expect(exportResponse.headers()["content-disposition"]).toContain("bazaar-lane-inventory.csv");
  const csv=await exportResponse.text();
  expect(csv).toContain("Studio ANC Headphones");
  expect(csv).not.toContain("Magnetic Power Bank");
  await page.getByLabel("Search inventory").fill("Studio ANC Headphones");
  await page.getByRole("button",{name:"Filter inventory"}).click();
  const row=page.getByRole("listitem").filter({has:page.getByRole("link",{name:"Edit stock for Studio ANC Headphones Graphite"})});
  await row.getByRole("link",{name:"Edit stock for Studio ANC Headphones Graphite"}).click();
  const stockForm=page.locator("form").filter({has:page.getByRole("button",{name:"Save Graphite stock"})});
  await stockForm.getByLabel("Stock").fill("2");
  await stockForm.getByRole("button",{name:"Save Graphite stock"}).click();
  await expect(stockForm.getByRole("status")).toHaveText("Saved.");
  await page.goto("/seller/dashboard/inventory?stock=low&q=Graphite");
  await expect(page.getByText("2 left · Low stock",{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);
  await page.getByRole("link",{name:/Sold out/}).click();
  await expect(page.getByRole("listitem").getByText("Sold out",{exact:true}).first()).toBeVisible();
  await page.getByLabel("Search inventory").fill("Magnetic Power Bank");
  await page.getByLabel("Stock status",{exact:true}).selectOption("all");
  await page.getByRole("button",{name:"Filter inventory"}).click();
  await expect(page.getByRole("heading",{name:"No matching variants"})).toBeVisible();
  await db.variant.update({where:{id:variant.id},data:{stock:variant.stock}});
});

test("buyers reuse saved delivery addresses and buy available items again",async({page,browser})=>{
  test.setTimeout(60000);
  const speaker=await db.variant.findFirstOrThrow({where:{product:{slug:"pocket-bluetooth-speaker"},stock:{gt:2}},orderBy:{price:"asc"}});
  const powerBank=await db.variant.findFirstOrThrow({where:{product:{slug:"magnetic-power-bank"},stock:{gt:0}}});
  await signIn(page,"buyer@bazaar.test");
  await page.getByRole("link",{name:"Saved addresses",exact:true}).click();
  const addressForm=page.locator("form").filter({has:page.getByRole("button",{name:"Save new address"})});
  const addresses=[
    {label:"Home",name:"Demo Recipient",phone:"03001234567",address:"13 Lane Street, Karachi",city:"Karachi"},
    {label:"Work",name:"Office Recipient",phone:"03007654321",address:"14 Office Street, Lahore",city:"Lahore"},
  ];
  for(const entry of addresses) {
    await addressForm.getByLabel("Address label").fill(entry.label);
    await addressForm.getByLabel("Recipient name").fill(entry.name);
    await addressForm.getByLabel("Phone number").fill(entry.phone);
    await addressForm.getByLabel("Street address").fill(entry.address);
    await addressForm.getByLabel("Delivery city").selectOption(entry.city);
    await addressForm.getByRole("button",{name:"Save new address"}).click();
    await expect(page.getByRole("article",{name:entry.label+" address"})).toBeVisible();
  }
  const office=page.getByRole("article",{name:"Work address"});
  await office.getByRole("button",{name:"Make default"}).click();
  await expect(office.getByText("Default",{exact:true})).toBeVisible();

  const city="Karachi",lines=[{id:speaker.id,quantity:2},{id:powerBank.id,quantity:1}];
  const quote=await (await page.request.post("/api/quote",{data:{lines,city}})).json();
  const placed=await page.request.post("/api/checkout",{data:{key:randomUUID(),lines,city,expectedTotal:quote.total,name:"Demo Recipient",email:"buyer@bazaar.test",phone:"03001234567",address:"13 Lane Street, Karachi",method:"cod"}});
  expect(placed.ok()).toBeTruthy();
  const {url}=await placed.json();
  const orderPath=String(url).split("?")[0];
  const anonymous=await browser.newPage();
  try {
    expect((await anonymous.request.post("/api/reorder",{form:{reference:orderPath.split("/").at(-1)!}})).status()).toBe(403);
    const address=await db.deliveryAddress.findFirstOrThrow({where:{label:"Work"}});
    expect((await anonymous.request.post("/api/addresses",{form:{id:address.id,action:"delete"}})).status()).toBe(403);
  } finally {await anonymous.close();}

  const purchasedSpeaker=await db.variant.findUniqueOrThrow({where:{id:speaker.id}});
  const purchasedPowerBank=await db.variant.findUniqueOrThrow({where:{id:powerBank.id}});
  try {
    await db.variant.update({where:{id:speaker.id},data:{price:2222,stock:1}});
    await db.variant.update({where:{id:powerBank.id},data:{stock:0}});
    await page.goto("/product/glazed-stoneware-mug");
    await page.getByRole("button",{name:"Add to cart"}).click();
    await expect(page.getByText("Added to your cart.",{exact:false})).toBeVisible();
    await page.goto(orderPath);
    await page.getByRole("button",{name:"Buy again",exact:true}).click();
    await expect(page.getByRole("status").filter({hasText:"Added 1 unit to your cart."})).toContainText("1 unavailable item was skipped.");
    await page.getByRole("link",{name:"View cart",exact:true}).click();
    await expect(page.getByText("Pocket Bluetooth Speaker",{exact:true})).toBeVisible();
    await expect(page.getByText("Glazed Stoneware Mug",{exact:true})).toBeVisible();
    await expect(page.getByText("Rs. 2,222",{exact:true})).toBeVisible();
    await expect(page.getByText("Magnetic Power Bank",{exact:true})).toHaveCount(0);
    await page.getByRole("link",{name:"Go to checkout"}).click();
    await expect(page.getByLabel("Full name")).toHaveValue("Office Recipient");
    await expect(page.getByLabel("Delivery city")).toHaveValue("Lahore");
    await page.getByLabel("Saved delivery address").selectOption({label:"Home · Karachi"});
    await expect(page.getByLabel("Full name")).toHaveValue("Demo Recipient");
    await expect(page.getByLabel("Delivery city")).toHaveValue("Karachi");
    await page.getByLabel("Saved delivery address").selectOption("");
    await expect(page.getByLabel("Street address")).toHaveValue("");
  } finally {
    await db.variant.update({where:{id:speaker.id},data:{price:speaker.price,stock:purchasedSpeaker.stock}});
    await db.variant.update({where:{id:powerBank.id},data:{stock:purchasedPowerBank.stock}});
  }
});

test("storefront motion respects reduced-motion preferences",async({page})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  const title=page.getByRole("heading",{name:"Good finds. Great prices.",exact:true});
  await expect(title).toBeVisible();
  await expect.poll(()=>title.evaluate(element=>getComputedStyle(element).animationName)).toBe("rise-in");
  const category=page.locator(".category-tiles a").first();
  await category.hover();
  await expect.poll(()=>category.evaluate(element=>getComputedStyle(element).transform)).not.toBe("none");

  await page.emulateMedia({reducedMotion:"reduce"});
  await expect.poll(()=>title.evaluate(element=>getComputedStyle(element).animationName)).toBe("none");
  await expect.poll(()=>category.evaluate(element=>getComputedStyle(element).transform)).toBe("none");
  await expect(page.getByRole("link",{name:"Shop the bazaar",exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Flash Deals",exact:true})).toBeVisible();
});
test("the expanded catalog is browsable with working product images",async({page,request})=>{
  await page.goto("/shop");
  await expect(page.getByText("10158 products",{exact:true})).toBeVisible();
  await page.goto("/shop?page=847");
  const finalPage=page.getByRole("region",{name:"Search results"});
  await expect(finalPage.getByText("Page 847 of 847")).toBeVisible();
  await expect(finalPage.getByRole("article")).toHaveCount(6);
  await page.goto("/shop?q=Bamboo+Chopping+Board&min=2400&max=2490&availability=in-stock&sort=price-high");
  const filtered=page.getByRole("region",{name:"Search results"});
  await expect(filtered.getByRole("article")).toHaveCount(8);
  await expect(filtered.getByRole("heading",{level:3}).first()).toHaveText(/BL-58-100/);
  await page.goto("/");
  const categories=page.locator(".category-tiles");
  const added=[
    ["Sports & Outdoors","sports-outdoors",48],
    ["Books & Stationery","books-stationery",50],
    ["Toys & Games","toys-games",52],
    ["Pet Supplies","pet-supplies",54],
    ["Travel Essentials","travel-essentials",56],
  ] as const;
  for(const [name,slug,index] of added) {
    await expect(categories.getByRole("link",{name,exact:true})).toBeVisible();
    const products=await db.product.findMany({where:{category:{slug}},include:{variants:true}});
    expect(products).toHaveLength(2);
    for(const product of products) {
      expect(product.variants[0].stock).toBeGreaterThan(0);
      const photo=await request.get(product.image);
      expect(photo.ok()).toBeTruthy();
      expect(photo.headers()["content-type"]).toContain("image/webp");
    }
    expect(new Set(products.map(product=>product.image))).toEqual(new Set(["/catalog/"+index+".webp","/catalog/"+(index+1)+".webp"]));
  }
  await categories.getByRole("link",{name:"Travel Essentials",exact:true}).click();
  const cubes=page.getByRole("heading",{name:"Carry-On Packing Cubes",exact:true});
  await expect(cubes).toBeVisible();
  await cubes.getByRole("link").click();
  await expect(page.getByRole("heading",{name:"Carry-On Packing Cubes",level:1})).toBeVisible();
  await page.getByRole("button",{name:"Add to cart"}).click();
  await expect(page.getByText("Added to your cart.",{exact:false})).toBeVisible();
});
test("all 100 department products can be browsed with their own catalog assets",async({page,request})=>{
  test.setTimeout(60000);
  await page.goto("/");
  const directory=page.locator(".category-directory");
  await directory.getByText("Browse 10 more categories",{exact:true}).click();
  const slugs=["kitchen-dining","tools-hardware","garden-patio","baby-essentials","automotive-accessories","computer-accessories","arts-crafts","bedding-bath","office-organisation","watches-jewellery"];
  for(const [index,slug] of slugs.entries()) {
    await expect(directory.locator('a[href="/category/'+slug+'"]')).toBeVisible();
    const products=await db.product.findMany({where:{category:{slug},active:true,slug:{not:{startsWith:"bulk-"}}},include:{variants:true}});
    expect(products).toHaveLength(10);
    expect(new Set(products.map(product=>product.image))).toEqual(new Set(Array.from({length:10},(_,item)=>"/catalog/"+(58+index*10+item)+".webp")));
    expect(products.every(product=>product.variants[0].price>0&&product.variants[0].stock>0)).toBeTruthy();
    for(const product of products) {
      const photo=await request.get(product.image);
      expect(photo.ok()).toBeTruthy();
      expect(photo.headers()["content-type"]).toContain("image/webp");
    }
  }
  await directory.getByRole("link",{name:"Kitchen & Dining",exact:true}).click();
  await expect(page.getByText("1010 products",{exact:true})).toBeVisible();
  await page.getByRole("searchbox",{name:"Search",exact:true}).fill("Bamboo Chopping Board");
  await page.getByRole("button",{name:"Apply filters"}).click();
  const results=page.getByRole("region",{name:"Search results"});
  await expect(results.getByText("101 products",{exact:false})).toBeVisible();
  await expect(results.getByRole("article")).toHaveCount(12);
  const numbered=page.getByRole("navigation",{name:"Product pages"});
  expect(await numbered.getByRole("link").count()).toBeLessThanOrEqual(7);
  await numbered.getByRole("link",{name:"Next page"}).click();
  await expect(page).toHaveURL(/page=2/);
  await page.goto("/product/bulk-bamboo-chopping-board-100");
  await expect(page.getByRole("img",{name:"Bamboo Chopping Board — BL-58-100",exact:true})).toHaveAttribute("src","/catalog/58.webp");
  await page.getByRole("button",{name:"Add to cart"}).click();
  await expect(page.getByText("Added to your cart.",{exact:false})).toBeVisible();
});
test("seller product photos upload to private S3 storage and publish with the listing",async({page,browser})=>{
  test.setTimeout(60000);
  await signIn(page,"seller1@bazaar.test");
  await expect(page).toHaveURL(/seller\/dashboard/);
  await page.goto("/seller/dashboard/products/new");
  await page.getByLabel("Product name").fill("Photo Storage Demo");
  await page.getByLabel("Description").fill("A test listing for private product media storage.");
  await page.getByLabel("First variant name").fill("Standard");
  await page.getByLabel("Price in PKR").fill("1790");
  await page.getByLabel("Stock",{exact:true}).fill("3");
  await page.getByLabel("List product in the storefront").uncheck();
  const upload=page.getByLabel("Upload product photo");
  await upload.setInputFiles({name:"fake.png",mimeType:"image/png",buffer:Buffer.from("not a product image")});
  await page.getByRole("button",{name:"Create product"}).click();
  await expect(page.getByRole("alert").filter({hasText:"Choose a valid JPEG, PNG, or WebP photo."})).toBeVisible();
  await upload.setInputFiles(join(process.cwd(),"public","catalog","0.webp"));
  await page.getByRole("button",{name:"Create product"}).click();
  await expect(page.getByRole("heading",{name:"Photo Storage Demo",level:1})).toBeVisible();

  const product=await db.product.findFirstOrThrow({where:{name:"Photo Storage Demo"}});
  expect(product.image).toMatch(/^\/api\/product-media\/[a-z0-9]+\/[a-f0-9-]+\.webp$/);
  const draft=await page.request.get(product.image);
  expect(draft.ok()).toBeTruthy();
  expect((await draft.body()).subarray(8,12).toString()).toBe("WEBP");

  const visitor=await browser.newPage();
  try {
    expect((await visitor.request.get(product.image)).status()).toBe(404);
    await signIn(visitor,"seller2@bazaar.test");
    await expect(visitor).toHaveURL(/seller\/dashboard/);
    expect((await visitor.request.get(product.image)).status()).toBe(404);
    const stolen=await visitor.request.post("/api/seller",{form:{action:"create",name:"Sample listing",brand:"Sample",description:"Sample listing description",categoryId:product.categoryId,image:product.image,label:"Standard",price:"1200",stock:"1"}});
    expect(stolen.status()).toBe(400);

    await page.getByLabel("List product in the storefront").check();
    await page.getByRole("button",{name:"Save product",exact:true}).click();
    await expect(page.getByRole("status").filter({hasText:"Saved."})).toBeVisible();
    await visitor.goto("/product/"+product.slug);
    await expect(visitor.getByRole("img",{name:"Photo Storage Demo",exact:true})).toHaveAttribute("src",product.image);
    expect((await visitor.request.get(product.image)).headers()["content-type"]).toBe("image/webp");
    expect((await visitor.request.get(product.image.replace(/[^/]+$/,"invalid.webp"))).status()).toBe(404);
  } finally {await visitor.close();}
});
for(const width of [375,1440]) {
  test("responsive layout, keyboard, filters and empty states at "+width+"px",async({page})=>{
    await page.setViewportSize({width,height:960});
    await page.goto("/");
    await expect(page.getByRole("heading",{name:"Good finds. Great prices."})).toBeVisible();
    if(process.env.BAZAAR_SCREENSHOTS) await page.screenshot({path:join(process.env.BAZAAR_SCREENSHOTS,"home-"+width+".png"),animations:"disabled"});
    await page.keyboard.press("Tab");
    const skip=page.getByRole("link",{name:"Skip to content"});
    await expect(skip).toBeFocused();
    expect(await skip.evaluate(el=>getComputedStyle(el).outlineWidth)).not.toBe("0px");
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
    const columns=await page.locator(".product-grid").first().evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(" ").length);
    expect(columns).toBe(width===375?2:6);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await page.goto("/shop?category=home&availability=sold-out&sort=price-low&max=99999");
    await expect(page.getByLabel("Category",{exact:true})).toHaveValue("home");
    await expect(page.getByLabel("Availability")).toHaveValue("sold-out");
    await expect(page.getByRole("region",{name:"Search results"}).getByText("Sold out",{exact:true})).toBeVisible();
    await page.goto("/shop?q=unknown-market-item-1234");
    await expect(page.getByRole("heading",{name:"No products found"})).toBeVisible();
    await page.getByRole("link",{name:"Clear filters"}).click();
    await expect(page.getByRole("navigation",{name:"Product pages"})).toBeVisible();
    await page.getByRole("link",{name:"Next page"}).click();
    await expect(page).toHaveURL(/page=2/);
    await page.goto("/cart");
    await expect(page.getByRole("heading",{name:"Your cart is empty"})).toBeVisible();
    await page.goto("/checkout");
    await expect(page.getByRole("heading",{name:"No items selected"})).toBeVisible();
  });
}
