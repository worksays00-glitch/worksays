import Link from "next/link";
const examples = [
  {name:"Ravi Kumar",trade:"Electrician",years:6,city:"Mumbai",initials:"RK",about:"Home wiring, switchboards and lighting installation. I focus on neat work and clear communication.",work:"Sample project: lighting and wiring for a renovated home."},
  {name:"Imran Shaikh",trade:"Plumber",years:8,city:"Pune",initials:"IS",about:"Bathroom fittings, water pipelines and leak repairs for homes and shops.",work:"Sample project: bathroom pipework and tap installation."},
  {name:"Suresh Patel",trade:"Carpenter",years:10,city:"Ahmedabad",initials:"SP",about:"Custom wardrobes, kitchen cabinets and furniture repairs. Practical designs with careful finishing.",work:"Sample project: fitted wardrobe with sliding doors."},
];
export function ProfileExamples(){return <div className="worker-page">
  <h1>3 sample work profiles</h1><p>Fictional examples only. These are not real workers and cannot be contacted.</p>
  {examples.map(p=><section className="card worker-identity" style={{marginBottom:16}} key={p.name}>
    <span className="pill">DEMO PROFILE</span><p><span className="avatar large">{p.initials}</span></p>
    <h2>{p.name}</h2><p className="worker-profession">{p.trade}</p><p>{p.years} years of experience · {p.city}</p><p>{p.about}</p>
    <div className="worker-buttons"><button className="outline" disabled>Contact · demo</button><button className="primary" disabled>Share profile · demo</button></div>
    <h3>Work example</h3><p>{p.work}</p>
  </section>)}
  <Link className="button primary" href="/profile/edit">Create your own profile</Link>
</div>}

