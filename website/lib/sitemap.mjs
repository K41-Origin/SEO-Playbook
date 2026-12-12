// Deterministic, deliberately narrow Sitemap Protocol serialization and validation.
const ns='http://www.sitemaps.org/schemas/sitemap/0.9';
export function serializeSitemap(urls){
 if(!urls.length||urls.length>50000||new Set(urls).size!==urls.length)throw Error('Invalid sitemap inventory');
 for(const u of urls){const p=new URL(u);if(p.protocol!=='https:'||p.hash||p.search||p.href!==u||u.length>=2048)throw Error('Invalid canonical URL: '+u);}
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="'+ns+'">\n'+urls.map(u=>'  <url>\n    <loc>'+u.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</loc>\n  </url>').join('\n')+'\n</urlset>\n';
 if(Buffer.byteLength(xml)>52428800)throw Error('Sitemap exceeds size limit');
 return xml;
}
export function verifySitemap(xml,urls){
 // Compare the complete document to the deterministic protocol serializer.
 // This rejects malformed XML, unexpected elements, duplicates and inventory drift.
 if(xml!==serializeSitemap(urls))throw Error('Sitemap serialization or inventory mismatch');
 return {count:urls.length,bytes:Buffer.byteLength(xml)};
}
