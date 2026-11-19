"use client";

import { PageHeader } from "@/components/page-header";

export default function NewLevelPage() {
  return (
    <>
      <PageHeader
        title="New level"
        description="Create a Cloud Lab level record and Studio project stub."
      />
      <div className="card">
        <form className="form-stack" onSubmit={(e) => e.preventDefault()}>
          <div className="form-field">
            <label htmlFor="title">Title</label>
            <input id="title" name="title" type="text" placeholder="Level title" />
          </div>
          <div className="form-field">
            <label htmlFor="author">Author credit</label>
            <input
              id="author"
              name="author"
              type="text"
              placeholder="Display name or handle"
            />
          </div>
          <button type="submit" className="btn">
            Create level
          </button>
          <p className="form-helper">
            Cloud Lab creates the Studio project when this flow is wired.
          </p>
        </form>
      </div>
    </>
  );
}
