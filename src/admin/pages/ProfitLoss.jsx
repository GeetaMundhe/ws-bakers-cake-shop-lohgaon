import { useState } from "react";
import DateRange from "../components/DateRange";
import { rangeFor } from "../format";
import Overview from "./profit/Overview";
import ProductProfit from "./profit/ProductProfit";
import CostsSuppliers from "./profit/CostsSuppliers";

const TABS = [["overview", "Overview"], ["products", "Product profit"], ["costs", "Costs & suppliers"]];

export default function ProfitLoss() {
  const [range, setRange] = useState(rangeFor("month"));
  const [tab, setTab] = useState("overview");
  const [from, to] = range;

  return (
    <>
      <div className="adm-toolbar">
        <DateRange from={from} to={to} onChange={(a, b) => setRange([a, b])} />
      </div>
      <div className="adm-tabs">
        {TABS.map(([k, l]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === "overview" && <Overview from={from} to={to} />}
      {tab === "products" && <ProductProfit from={from} to={to} />}
      {tab === "costs" && <CostsSuppliers from={from} to={to} />}
    </>
  );
}