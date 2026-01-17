from django.contrib import admin
from .models import Brand, Product, Supplier, SupplierTransaction, Invoice, InvoiceItem

# This makes them visible in the Admin Panel
admin.site.register(Brand)
admin.site.register(Product)
admin.site.register(Supplier)
admin.site.register(SupplierTransaction)
admin.site.register(Invoice)
admin.site.register(InvoiceItem)