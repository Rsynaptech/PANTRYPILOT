# Architecture

The repository is a feature-oriented npm monorepo. `apps/api` hosts Express and Mongoose; `apps/web` hosts the Vite React application; `packages/shared` contains reusable normalization utilities.

Clients call versioned REST endpoints under `/api/v1`. Authentication uses bearer JWT. Household authorization is enforced by active `HouseholdMember` records. MongoDB stores persistent application data.
