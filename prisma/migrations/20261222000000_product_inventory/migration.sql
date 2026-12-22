BEGIN;
-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "intro" TEXT,
    "headline" TEXT[],
    "visible" BOOLEAN NOT NULL DEFAULT false,
    "isNew" BOOLEAN NOT NULL DEFAULT false,
    "bestSeller" BOOLEAN NOT NULL DEFAULT false,
    "warranty" TEXT,
    "videoUrl" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductCategory" (
    "productId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("productId","categoryId")
);

-- CreateTable
CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "finish" TEXT NOT NULL,
    "sku" TEXT NOT NULL DEFAULT ('BRN-'::text || upper(substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 16))),
    "position" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "price" DECIMAL(12,2) NOT NULL,
    "salePrice" DECIMAL(12,2),
    "saleStart" TIMESTAMPTZ(3),
    "saleEnd" TIMESTAMPTZ(3),
    "costPrice" DECIMAL(12,2),
    "stock" INTEGER NOT NULL DEFAULT 0,
    "lowStockThreshold" INTEGER NOT NULL DEFAULT 5,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "alt" TEXT NOT NULL,

    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductSpecification" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductSpecification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryMovement" (
    "id" TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
    "variantId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "balance" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "actorId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");

-- CreateIndex
CREATE INDEX "ProductCategory_categoryId_idx" ON "ProductCategory"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_sku_key" ON "ProductVariant"("sku");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_productId_finish_key" ON "ProductVariant"("productId", "finish");

-- CreateIndex
CREATE UNIQUE INDEX "ProductImage_productId_position_key" ON "ProductImage"("productId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ProductSpecification_productId_label_key" ON "ProductSpecification"("productId", "label");

-- CreateIndex
CREATE INDEX "InventoryMovement_variantId_createdAt_idx" ON "InventoryMovement"("variantId", "createdAt");

ALTER TABLE "ProductCategory" ADD CONSTRAINT "ProductCategory_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCategory" ADD CONSTRAINT "ProductCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductSpecification" ADD CONSTRAINT "ProductSpecification_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ProductVariant"
 ADD CONSTRAINT valid_stock CHECK (stock >= 0 AND "lowStockThreshold" >= 0),
 ADD CONSTRAINT valid_prices CHECK (price > 0 AND "costPrice" >= 0 AND "salePrice" > 0 AND "salePrice" < price),
 ADD CONSTRAINT valid_window CHECK (("salePrice" IS NOT NULL OR ("saleStart" IS NULL AND "saleEnd" IS NULL)) AND "saleEnd" > "saleStart");
ALTER TABLE "ProductImage" ADD CONSTRAINT ten_slots CHECK (position BETWEEN 0 AND 9);

-- Each actual stock change creates one history row in the same transaction.
-- Admin/order writers can set transaction-local burneeys.reason and burneeys.actor_id.
CREATE FUNCTION burneeys_stock_history() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE previous_stock integer := 0;
BEGIN
 IF TG_OP = 'UPDATE' THEN previous_stock := OLD.stock; END IF;
 IF NEW.stock <> previous_stock THEN
   INSERT INTO "InventoryMovement" ("variantId",delta,balance,reason,"actorId")
   VALUES (NEW.id,NEW.stock - previous_stock,NEW.stock,
     COALESCE(NULLIF(current_setting('burneeys.reason',true),''),CASE WHEN TG_OP='INSERT' THEN 'Opening stock' ELSE 'Adjustment' END),
     NULLIF(current_setting('burneeys.actor_id',true),''));
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER burneeys_record_stock AFTER INSERT OR UPDATE OF stock ON "ProductVariant"
FOR EACH ROW EXECUTE FUNCTION burneeys_stock_history();

-- Keep the storefront IDs, preview prices and gallery render keys.
INSERT INTO "Category" (id,name,position) VALUES
 ('home','Home & Decor',0),('desk','Desk Essentials',1),('lights','Lights & Displays',2),('gifts','Fun & Gifts',3);
INSERT INTO "Product" (id,title,description,intro,headline,visible,position,"updatedAt") VALUES
 ('clock','Hollow Clock','A ring-shaped clock with floating hands. This preview follows the local time on your device.','Two hands float inside an open ring. A quiet visual trick for your desk, shelf or bedside table.',ARRAY['Time.','Reimagined.'],true,0,now()),
 ('hourglass','LED Hourglass','Amber points of light trickle between two diamond displays. The animation illustrates the effect rather than measuring time.','Watch amber lights fall through the centre of a digital hourglass.',ARRAY['Watch time','flow.'],true,1,now()),
 ('visualizer','Sound Visualizer','A colourful display that turns sound into columns of light. These sample bars are animated without using your microphone.','A row of colourful lights brings the rhythm of your music to your desk.',ARRAY['See what','you hear.'],true,2,now());
INSERT INTO "ProductCategory" VALUES
 ('clock','home'),('clock','desk'),('hourglass','desk'),('hourglass','lights'),('hourglass','gifts'),
 ('visualizer','home'),('visualizer','lights'),('visualizer','gifts');
INSERT INTO "ProductVariant" (id,"productId",finish,position,price)
 SELECT p.id || '-' || lower(f.finish),p.id,f.finish,f.pos,p.price
 FROM (VALUES ('clock',8990),('hourglass',5490),('visualizer',6990)) p(id,price)
 CROSS JOIN (VALUES ('Black',0),('Graphite',1)) f(finish,pos);
INSERT INTO "ProductImage" (id,"productId",position,source,alt)
 SELECT p.id || '-' || n,p.id,n,CASE n WHEN 0 THEN 'front' WHEN 1 THEN '/images/categories/' || a.file || '.webp' ELSE 'detail' END,
 p.title || CASE n WHEN 0 THEN ' front view' WHEN 1 THEN ' preview' ELSE ' detail' END
 FROM "Product" p JOIN (VALUES ('clock','time'),('hourglass','glow'),('visualizer','sound')) a(id,file) ON a.id=p.id
 CROSS JOIN generate_series(0,2) n;
INSERT INTO "ProductSpecification" (id,"productId",label,value,position)
 SELECT id || '-spec-' || n,id,(ARRAY['Display','Design','Placement'])[n],spec[n],n-1
 FROM (VALUES ('clock',ARRAY['Analog display','Open ring','Tabletop base']),
 ('hourglass',ARRAY['Amber LED display','Twin diamond panels','Tabletop base']),
 ('visualizer',ARRAY['Multicolour LED bars','Landscape display','Tabletop'])) a(id,spec)
 CROSS JOIN generate_series(1,3) n;

-- Validate existing records only after the matching products are present.
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_productId_finish_fkey" FOREIGN KEY ("productId", "finish") REFERENCES "ProductVariant"("productId", "finish") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
