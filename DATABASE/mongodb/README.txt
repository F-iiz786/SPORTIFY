SPORTIFY - Sample Database Data (MongoDB)

This folder contains a ready-to-run MongoDB seeding script so your DATABASE/
directory is not empty for submission and reviewers can quickly populate data.

Files
- seed_sample_data.js  -> Inserts sample Users, Products, Events, Orders, Reviews, etc.

How to Run
1) Ensure you have a MongoDB connection string (local or cloud).
2) Set MONGODB_URI in your environment, or place it in:
   PREREQUISITES/Local_Environment/backend.env

3) From the project root, run:
   node DATABASE/mongodb/seed_sample_data.js --reset

Flags
--reset / --drop / --fresh : clears related collections before inserting sample data
--keep                    : do not delete existing data (use with caution)

Sample Accounts (created by the seed)
- Admin:    admin@sportify.local     / Admin123!
- Seller 1: seller@sportify.local    / Seller123!
- Seller 2: seller2@sportify.local   / Seller123!
- Customer: customer@sportify.local  / Customer123!
- Customer: customer2@sportify.local / Customer123!

