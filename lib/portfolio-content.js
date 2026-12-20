import "server-only";

import { cache } from "react";
import { getSql } from "./neon";
import { resolveObjectReferences } from "./object-storage";

export const getPortfolioContent = cache(async function getPortfolioContent() {
  try {
    const sql = getSql();
    const [row] = await sql`
      SELECT content
      FROM public.portfolio_content
      WHERE id = 'primary'
      LIMIT 1
    `;

    return row ? await resolveObjectReferences(row.content) : null;
  } catch (error) {
    throw new Error(`Could not load portfolio content: ${error.message}`, { cause: error });
  }
});
