require('dotenv').config()
const {neon}=require('@neondatabase/serverless')
async function main(){const id=process.argv[2];if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||'')||!process.env.DATABASE_URL)throw Error('Usage: npm run grant-owner -- <verified account UUID>; DATABASE_URL required');const sql=neon(process.env.DATABASE_URL);const [row]=await sql`UPDATE accounts SET role='owner' WHERE id=${id} RETURNING id,username,role`;if(!row)throw Error('Account not found');console.log(row)}
main().catch(e=>{console.error(e.message);process.exitCode=1})
