"use client";

import { useState } from "react";

type GalleryImage={url:string;alt?:string|null};

export default function ProductGallery({images,name,featured}:{images:GalleryImage[];name:string;featured:boolean}){
 const [active,setActive]=useState(0);
 const selected=images[active];
 return <section className="productDetailGallery" aria-label={name+" image gallery"}>
  <div className="productDetailMainImage">
   {selected?.url?<img src={selected.url} alt={selected.alt||name+" product view "+(active+1)}/>:<div className="productImagePlaceholder"><span>gm✳</span><small>YOUR BRAND, YOUR WAY</small></div>}
   {featured&&<span className="productTag">FEATURED</span>}
   {images.length>1&&<span className="productGalleryCount" aria-live="polite">{active+1} / {images.length}</span>}
  </div>
  {images.length>1&&<div className="productDetailThumbs" role="group" aria-label="Choose product image">{images.slice(0,5).map((img,i)=><button key={img.url+i} type="button" className={i===active?"productThumb active":"productThumb"} onClick={()=>setActive(i)} aria-label={"Show image "+(i+1)+" of "+images.length} aria-pressed={i===active}><img src={img.url} alt={img.alt||name+" view "+(i+1)}/></button>)}</div>}
 </section>;
}
