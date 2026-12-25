import { Explorer } from "./Explorer";
import { BikePrices, CustomersSection, JulySection, TogetherSection, TypesSection } from "./Findings";
import { Header } from "./Header";
import { Pipeline } from "./Pipeline";
import { Ring } from "./Ring";
import { file, PORTFOLIO, REPO, Section } from "./ui/kit";
import "./page.css";

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Ring /><Explorer /><JulySection /><BikePrices /><TypesSection /><CustomersSection /><TogetherSection />
        <div className="h-28 sm:h-40" />
        <Pipeline />
        <Section title="What to keep in mind">
          <ul className="m-0 grid max-w-[62ch] list-disc gap-4 pl-5 text-(--soft)">
            <li>AdventureWorks is a sample company made by Microsoft, so none of these are real sales or real people.</li>
            <li>Sales are quantity times list price, and profit takes away the listed product cost. The files have no discounts, shipping or wages.</li>
            <li>The records stop on June 30, 2017, so 2017 covers half a year.</li>
            <li>The four steps ran on one computer with SQLite, a small database. The Azure, PySpark and dbt versions are written, and the repository has no saved run of them.</li>
          </ul>
        </Section>
      </main>
      <footer className="wrap foot">
        <p className="m-0 max-w-[40ch] text-(--soft)">Built by Kartikeya Rana. <a className="link" href={PORTFOLIO}>See my other projects</a>, <a className="link" href={REPO}>read the code</a> or <a className="link" href="mailto:kartikeyarana2004@gmail.com">send me an email</a>. <a className="link" href={file("web/THIRD_PARTY.md")}>Design credits</a></p>
        <p className="big m-0">AdventureWorks sales</p>
      </footer>
    </>
  );
}
