# Viva Questions

1. **Why MERN?** JavaScript across both tiers and MongoDB's document model fit evolving household records.
2. **How are passwords protected?** bcrypt hashes and no plaintext password values are stored.
3. **How does JWT work?** Login creates a signed short-lived bearer token containing user identity and role.
4. **How is authorization enforced?** Protected middleware validates JWT and household membership or administrator role.
5. **What is a household owner?** The household creator who manages membership and household settings.
6. **How are invitations secure?** A random token is sent to the user while only its SHA-256 hash and expiry are stored.
7. **How are private records isolated?** Queries include the household ID and membership middleware verifies access.
8. **Why Mongoose?** It provides schemas, validation, references, indexes, and ODM queries.
9. **How are negative quantities prevented?** Schema and endpoint validation require non-negative or positive quantities.
10. **How are consumed quantities consistent?** A transaction compares quantity before decrement and records the operation.
11. **What is an idempotency key?** A caller-provided unique key preventing a purchase or inventory operation from running twice.
12. **How are expiry dates classified?** Relative to the configured threshold and the current date.
13. **Are expiry dates safety guarantees?** No; they are organizational recorded dates, and food condition must be checked.
14. **How does recipe matching work?** It compares normalized names and units, availability, and quantity.
15. **How are aliases handled?** Canonical ingredients include alias arrays used during matching.
16. **How are units normalized?** Shared aliases map grams and kilograms and milliliters and liters to canonical values.
17. **When are incompatible units retained?** When no supported compatible conversion exists; the system does not invent conversions.
18. **How are meal plans stored?** A household record contains week start and meal slots with recipes and servings.
19. **How is shopping generation performed?** Requirement quantities are scaled and combined, then pantry quantities are subtracted.
20. **How are duplicates prevented?** Shopping items are combined by ingredient and unit.
21. **How are purchased items transferred?** Purchased items are marked processed and restocked or inserted into the pantry.
22. **How is spending tracked?** Expense records store amount, currency, category, store, and date.
23. **Why avoid mixed currency totals?** Totals must not combine unsupported currencies; household currency is captured with records.
24. **How is waste estimated?** Only a user-recorded or supported purchase-associated estimate is stored.
25. **What do analytics show?** MongoDB-backed inventory, spending, and waste aggregations.
26. **How are empty states handled?** The UI clearly displays no-data views instead of fabricated statistics.
27. **How are notifications stored?** Database notifications belong to users and may reference households or entities.
28. **How are duplicate notifications avoided?** Notification creation should use stable related entity keys or scheduled dedupe checks.
29. **How are public recipes moderated?** Administrator endpoints update publication status.
30. **How are user roles protected?** Only admin middleware can execute administrator routes.
31. **How is XSS reduced?** React escapes rendered text and API validation constrains input.
32. **How are credentials protected?** Passwords are hashed and secrets remain in environment variables.
33. **How is CORS configured?** Production origins can be restricted through `CORS_ORIGIN`.
34. **Why Helmet and rate limiting?** They add security headers and basic abuse resistance.
35. **What is the deployment architecture?** React on Vercel, Express on Render, and MongoDB Atlas.
36. **How is the database seeded safely?** The seed script is idempotent and blocks production unless explicitly enabled.
37. **How is the frontend responsive?** CSS breakpoints provide desktop navigation and mobile navigation.
38. **How is accessibility considered?** Semantic forms, labels, keyboard-operable controls, and status text are used.
39. **How is the project tested?** Vitest and Supertest cover API behavior; Vitest can cover shared utilities.
40. **What are known limitations?** Public deployment and live database credentials require separate account access.
