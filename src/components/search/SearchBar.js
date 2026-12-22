"use client";

import { Search } from "lucide-react";

export default function SearchBar({ defaultValue = "", placeholder = "Search countries, capitals, stories…", autoFocus = false }) {
  return (
    <form action="/search" method="get" role="search" className="search-form">
      <div className="search-form__grow">
        <label htmlFor="global-search" style={{ position: "absolute", left: "-9999px" }}>Search World Explorer</label>
        <input
          id="global-search"
          className="input"
          type="search"
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
          autoFocus={autoFocus}
          autoComplete="off"
        />
      </div>
      <button className="btn btn--accent" type="submit">
        <Search size={18} aria-hidden="true" /> Search
      </button>
    </form>
  );
}
