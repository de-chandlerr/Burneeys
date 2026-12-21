CREATE TABLE "CartItem" (
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "productId" TEXT NOT NULL, "finish" TEXT NOT NULL,
 "quantity" INTEGER NOT NULL CHECK ("quantity" > 0), "position" INTEGER NOT NULL,
 PRIMARY KEY ("userId","productId","finish")
);
CREATE TABLE "WishlistItem" (
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "productId" TEXT NOT NULL, "position" INTEGER NOT NULL,
 PRIMARY KEY ("userId","productId")
);
CREATE TABLE "ShoppingImport" (
 "id" TEXT PRIMARY KEY,
 "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ShoppingImport_userId_idx" ON "ShoppingImport"("userId");
