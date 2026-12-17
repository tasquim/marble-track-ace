<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the public production agenda separate from the authenticated manager area so private customer fields never enter the public response.
- Use the database RPC for public production reads because it exposes only the approved limited field set.
- Materials are a manager-only catalog referenced by production jobs; public reads join only the material name through the limited RPC to preserve privacy and reflect catalog edits.
- Public SSR production reads use a server publishable client inside a server function so browser session storage never participates in server reads.
- Build daily, Monday–Sunday weekly and calendar-month WhatsApp summaries from an explicit public-field allowlist for the selected category and reference date, independent of agenda filters, to prevent sharing private fields.
- Keep WhatsApp preview edits in local drafts keyed by category, period and calendar range; send the displayed draft so refreshes and period switches do not overwrite manual changes.
- Reuse the measurement Maps control across list, calendar and details; build destinations only from the measurement address to keep navigation consistent and avoid empty searches.
- Calculate monthly highlights from category-wide public jobs by scheduled delivery month, independently of agenda filters; report completion rate rather than punctuality because completion dates are not available for every category.
- Organize manager sections with shared accessible tabs on the existing authenticated page; keep service state shared and financial/material panels mounted so switching tabs preserves edits and filters.
- Keep national-holiday detection in a browser-safe calendar helper used by deliveryDate, so manual and photo registration share the same calculation without network dependencies.
- Keep quote pricing in pure TypeScript and procedural geometry in a lazy-loaded client-only viewer; both must use the same piece dimensions so visual edits match billable areas.
- Quotes, material prices and extra rates are manager-only; retain saved breakdowns until an explicit geometry/material change or recalculation to avoid silently repricing saved quotes.
- Keep slab uploads in private manager-only storage and persist paths, not signed URLs; browser hooks renew temporary image access without changing prices.
- Project stone photographs in shared world-space physical units for all stone meshes, using photographed dimensions and separate finish roughness; reference samples are not exact lot or cutting-layout guarantees.
- Render quote dimensions as camera-facing canvas sprites from the editable parameters, and share basin/faucet coordinates through a pure helper, so annotations export with the PNG and fittings stay aligned without affecting pricing.
- Define assembly cut pieces and countertop outlines in browser-safe pure helpers consumed by pricing, isometric gallery previews and the 3D scene; this prevents new categories from rendering unbilled stone panels or mismatched dimensions.
- Use one photo-textured preview renderer and semantic stage token throughout the quote gallery; consistent material and framing keep categories visually comparable.
- Share quotes through unguessable capability tokens and allowlisted saved snapshots, never public table reads; sign only the snapshot's authorized slab photo and approve only the exact displayed revision to isolate customers and prevent stale approvals.
- Resolve optional side-skirt edges in the shared piece helper for pricing, previews, dimensions and 3D; default the saved parameter to zero so older quotes and customer links remain compatible.
- Use the selected model name for main quote pieces; normalize legacy generic breakdown labels for display without recalculating saved quantities, prices or customer approval revisions.
- Duplicate quotes as unsaved drafts by clearing identity, share token and approval status while retaining editable fields and saved pricing; only an explicit save inserts the independent quote and publishes its own link.
- Delete saved quotes only after confirmation and a returned deleted row; rely on the quote-share cascade and clear editor identity to prevent resurrecting deleted quotes.
- Keep kitchen stone outlines and edge runs shared by pricing, gallery and 3D; preserve model IDs and parameter keys so saved and public quotes remain compatible. U-shaped returns are independent, with legacy returnLength supplying both sides when separate values are absent.
- Keep kitchen environment illustrations in quote-kitchen.ts outside pricing; stone supports and cabinet panels belong in stonePieces, while missing machining rates produce pending zero-price lines.

- Keep bathroom illustrative furniture in quote-bathroom.ts outside stone pricing; shared basin layouts drive multi-basin previews and scenes so furniture never occupies basin openings.
