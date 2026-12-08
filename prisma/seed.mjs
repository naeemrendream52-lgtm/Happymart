import { PrismaClient } from "@prisma/client";
import { expandedCatalog } from "./catalog-expansion.mjs";
import { departmentCatalog } from "./department-catalog.mjs";
import { bulkProductCount,seedBulkCatalog } from "./bulk-catalog.mjs";
import { randomBytes, scryptSync } from "node:crypto";
const db = new PrismaClient();
const catalog = [
  [
    {
      "name": "Studio ANC Headphones",
      "price": 12990,
      "index": 0
    },
    {
      "name": "Pocket Bluetooth Speaker",
      "price": 4890,
      "index": 1
    },
    {
      "name": "Silver Compact Camera",
      "price": 24990,
      "index": 2
    },
    {
      "name": "Mini Home Projector",
      "price": 21990,
      "index": 3
    },
    {
      "name": "Arc LED Desk Lamp",
      "price": 3890,
      "index": 4
    },
    {
      "name": "Indoor Wi-Fi Camera",
      "price": 8490,
      "index": 5
    },
    {
      "name": "Pulse Smartwatch",
      "price": 9990,
      "index": 6
    },
    {
      "name": "Quiet Wireless Keyboard",
      "price": 5490,
      "index": 7
    }
  ],
  [
    {
      "name": "Magnetic Power Bank",
      "price": 5990,
      "index": 8
    },
    {
      "name": "Soft-Touch Phone Case",
      "price": 1190,
      "index": 9
    },
    {
      "name": "30W USB-C Wall Charger",
      "price": 3190,
      "index": 10
    },
    {
      "name": "Braided USB-C Cable",
      "price": 990,
      "index": 11
    },
    {
      "name": "Pocket Phone Tripod",
      "price": 1990,
      "index": 12
    },
    {
      "name": "Peach Wireless Earbuds",
      "price": 5290,
      "index": 13
    },
    {
      "name": "Foldable Phone Stand",
      "price": 1490,
      "index": 14
    },
    {
      "name": "Dashboard Phone Mount",
      "price": 1690,
      "index": 15
    }
  ],
  [
    {
      "name": "Quilted Everyday Tote",
      "price": 2990,
      "index": 16
    },
    {
      "name": "Cotton Weekend Cap",
      "price": 1390,
      "index": 17
    },
    {
      "name": "Relaxed Cotton Tee",
      "price": 1690,
      "index": 18
    },
    {
      "name": "Indigo Straight Jeans",
      "price": 3990,
      "index": 19
    },
    {
      "name": "Ivory Court Sneakers",
      "price": 4890,
      "index": 20
    },
    {
      "name": "Everyday Crossbody Bag",
      "price": 3490,
      "index": 21
    },
    {
      "name": "Sage Fleece Sweatshirt",
      "price": 2990,
      "index": 22
    },
    {
      "name": "Classic Square Sunglasses",
      "price": 1490,
      "index": 23
    }
  ],
  [
    {
      "name": "Daily Hydration Serum",
      "price": 2190,
      "index": 24
    },
    {
      "name": "Saffron Glow Face Cream",
      "price": 2390,
      "index": 25
    },
    {
      "name": "Peach Lip Balm",
      "price": 790,
      "index": 26
    },
    {
      "name": "Gentle Daily Cleanser",
      "price": 1890,
      "index": 27
    },
    {
      "name": "Wooden Detangling Brush",
      "price": 1090,
      "index": 28
    },
    {
      "name": "Everyday Makeup Brush Trio",
      "price": 1990,
      "index": 29
    },
    {
      "name": "Daily SPF 50 Sunscreen",
      "price": 2590,
      "index": 30
    },
    {
      "name": "Botanical Soap Set",
      "price": 1290,
      "index": 31
    }
  ],
  [
    {
      "name": "Glazed Stoneware Mug",
      "price": 1090,
      "index": 32
    },
    {
      "name": "Saffron Woven Throw",
      "price": 3290,
      "index": 33
    },
    {
      "name": "Clear Glass Carafe",
      "price": 1690,
      "index": 34
    },
    {
      "name": "Hand-Glazed Bud Vase",
      "price": 1490,
      "index": 35
    },
    {
      "name": "Cotton Bath Towel Set",
      "price": 2790,
      "index": 36
    },
    {
      "name": "Woven Storage Basket",
      "price": 2490,
      "index": 37
    },
    {
      "name": "Digital Kitchen Scale",
      "price": 2890,
      "index": 38
    },
    {
      "name": "Sage Serving Bowl",
      "price": 1990,
      "index": 39
    }
  ],
  [
    {
      "name": "House Blend Coffee",
      "price": 1990,
      "index": 40
    },
    {
      "name": "Roasted Almonds",
      "price": 1190,
      "index": 41
    },
    {
      "name": "Wildflower Honey",
      "price": 1590,
      "index": 42
    },
    {
      "name": "Black Breakfast Tea",
      "price": 790,
      "index": 43
    },
    {
      "name": "Everyday Spice Blend",
      "price": 590,
      "index": 44
    },
    {
      "name": "Dark Chocolate Bar",
      "price": 690,
      "index": 45
    },
    {
      "name": "Soft Pitted Dates",
      "price": 990,
      "index": 46
    },
    {
      "name": "Aged Basmati Rice",
      "price": 1490,
      "index": 47
    }
  ]
];
const categories = ["Electronics","Mobile Accessories","Fashion","Beauty","Home","Groceries"];
const sellerNames = ["Audio Avenue","Pocket Supply","Thread & Form","Petal Works","Room Theory","The Pantry Post"];
const sellerDescriptions = [
  "Sound, lighting and tech for a better everyday setup.",
  "Phone accessories for desks, bags and commutes.",
  "Easy layers and everyday accessories with a relaxed fit.",
  "Straightforward skincare and beauty essentials.",
  "Soft goods and tableware for rooms you live in.",
  "Small-batch pantry staples for daily cooking and tea breaks.",
];
const labels = [["Graphite","Sand"],["Standard","Compact"],["Small","Medium","Large"],["Regular","Travel size"],["Standard","Large"],["Single pack","Twin pack"]];
const specifications = [
  ["Connectivity: Wireless and wired options","In the box: Product and quick-start guide"],
  ["Compatibility: Check device dimensions before ordering","In the box: One selected accessory"],
  ["Care: Follow the instructions on the garment label","Fit: Select your usual size for a relaxed fit"],
  ["Storage: Keep cool and dry","Use: Follow the product label for application"],
  ["Care: Wipe or hand wash as appropriate","Finish: See the gallery for the pictured finish"],
  ["Storage: Keep sealed in a cool, dry place","Contents: See the package for ingredients and allergens"],
];
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const now = Date.now();
const days = (count) => new Date(now + count * 86400000);
const password = "BazaarDemo!26";
function passwordHash() {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password,salt,64).toString("hex");
}
async function account(email,name,role,sellerId) {
  await db.account.upsert({where:{email},update:{},create:{email,name,role,sellerId,passwordHash:passwordHash()}});
}
try {
  await account("admin@bazaar.test","Bazaar Lane Admin","admin");
  await account("buyer@bazaar.test","Demo Buyer","buyer");
  for (const [i, categoryName] of categories.entries()) {
    const category = await db.category.upsert({where:{slug:slug(categoryName)},update:{},create:{slug:slug(categoryName),name:categoryName}});
    const name = sellerNames[i];
    const seller = await db.seller.upsert({where:{slug:slug(name)},update:{},create:{slug:slug(name),name,description:sellerDescriptions[i],status:"approved"}});
    await account("seller"+(i+1)+"@bazaar.test",name,"seller",seller.id);
    for (const [j, item] of catalog[i].entries()) {
      const activeDeal = j === 0 || (j === 3 && i % 2 === 0);
      const expiredDeal = j === 4;
      const variantLabels = i === 2 && ![2,3,4,6].includes(j) ? ["Standard","Alternate color"] : labels[i];
      await db.product.upsert({
        where:{slug:slug(item.name)},update:{},create:{
          slug:slug(item.name),name:item.name,brand:name,description:item.name+" from "+name+". "+sellerDescriptions[i],
          specs:JSON.stringify(specifications[i]),image:"/catalog/"+item.index+".webp",
          categoryId:category.id,sellerId:seller.id,
          dealPercent:activeDeal || expiredDeal ? 10 + (i % 3)*5 : null,
          dealStart:activeDeal || expiredDeal ? days(-2) : null,
          dealEnd:activeDeal ? days(7) : expiredDeal ? days(-1) : null,
          variants:{create:variantLabels.map((label,k)=>({
            label,price:item.price+k*(i === 5 ? Math.round(item.price*.8) : 100),stock:j===7 || (j===1 && k===1) ? 0 : 12+i+j-k,
          }))},
        },
      });
    }
  }
  for (const group of [...expandedCatalog,...departmentCatalog]) {
    const category=await db.category.upsert({where:{slug:slug(group.category)},update:{},create:{slug:slug(group.category),name:group.category}});
    const seller=await db.seller.findUniqueOrThrow({where:{slug:slug(group.seller)}});
    for (const item of group.products) {
      const productSlug=slug(item.name);
      await db.product.upsert({where:{slug:productSlug},update:{},create:{
        slug:productSlug,name:item.name,brand:group.seller,description:item.description,specs:JSON.stringify(item.specs),
        image:"/catalog/"+item.image+".webp",categoryId:category.id,sellerId:seller.id,
        variants:{create:{label:item.variant,price:item.price,stock:item.stock}},
      }});
    }
  }
  await db.voucher.upsert({where:{code:"LANE500"},update:{},create:{code:"LANE500",amount:500,minSubtotal:3000,startsAt:days(-1),endsAt:days(60)}});
  await seedBulkCatalog(db);
  console.log("Bazaar Lane demo is ready: "+(158+bulkProductCount)+" products across 21 categories, six sellers, and voucher LANE500.");
} finally {
  await db.$disconnect();
}
