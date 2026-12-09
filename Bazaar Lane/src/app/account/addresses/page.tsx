import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminDenied } from "@/components/portal";
import { ManageForm } from "@/components/manage-form";
import { currentAccount } from "@/lib/auth";
import { addressList } from "@/lib/buyer-tools";
import { cities } from "@/lib/presentation";

export const metadata={title:"Saved addresses",robots:{index:false,follow:false}};
type Address=Awaited<ReturnType<typeof addressList>>[number];

function AddressFields({address}:{address?:Address}) {
  return <>
    <label>Address label<input name="label" defaultValue={address?.label} placeholder="Home or work" maxLength={40} required/></label>
    <div className="two-fields">
      <label>Recipient name<input name="name" defaultValue={address?.name} autoComplete="name" minLength={2} maxLength={100} required/></label>
      <label>Phone number<input name="phone" type="tel" defaultValue={address?.phone} autoComplete="tel" minLength={10} maxLength={23} required/></label>
    </div>
    <label>Street address<textarea name="address" defaultValue={address?.address} autoComplete="street-address" minLength={8} maxLength={250} required/></label>
    <label><span id={"city-"+(address?.id??"new")}>Delivery city</span><select name="city" aria-labelledby={"city-"+(address?.id??"new")} defaultValue={address?.city??""} required>
      <option value="" disabled>Choose a city</option>{Object.keys(cities).map(city=><option key={city}>{city}</option>)}
    </select></label>
  </>;
}

export default async function SavedAddresses() {
  const account=await currentAccount();
  if(!account) redirect("/account");
  if(account.role!=="buyer") return <AdminDenied title="Saved addresses" message="A buyer account is required."/>;
  const addresses=await addressList(account.id);
  return <div className="shell inner-page">
    <p className="crumb"><Link href="/account">Back to your account</Link></p>
    <div className="page-intro"><h1>Saved addresses</h1><p>Manage delivery details you can reuse at checkout.</p></div>
    <div className="dashboard-grid">
      <section className="panel stack"><h2>Add an address</h2>
        <ManageForm endpoint="addresses" action="save" label="Save new address"><AddressFields/></ManageForm>
      </section>
      <section className="stack" aria-label="Address book">
        {!addresses.length&&<div className="panel empty"><h2>No addresses saved</h2><p>Add a delivery address to get started.</p></div>}
        {addresses.map((address,index)=><article className="panel stack" aria-label={address.label+" address"} key={address.id}>
          <div className="shipment-title"><h2>{address.label}</h2>{index===0&&<span className="status-pill">Default</span>}</div>
          <p>{address.name} · {address.phone}<br/>{address.address}, {address.city}</p>
          <details><summary>Edit address</summary><ManageForm endpoint="addresses" action="save" id={address.id} label="Save address changes"><AddressFields address={address}/></ManageForm></details>
          {index!==0&&<ManageForm endpoint="addresses" action="prefer" id={address.id} label="Make default"/>}
          <details><summary>Remove address</summary><ManageForm endpoint="addresses" action="delete" id={address.id} label="Confirm removal"><p>This address will be removed from your address book.</p></ManageForm></details>
        </article>)}
      </section>
    </div>
  </div>;
}
