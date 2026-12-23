// Temporary: lets both homepage trials build from one branch. Drop once one is picked.
export default process.env.HOME_LAYOUT === "cards" ? "cards" : "rows";
