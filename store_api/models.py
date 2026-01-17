from django.db import models
from django.utils import timezone
from decimal import Decimal

class Brand(models.Model):
    name = models.CharField(max_length=100, unique=True)
    
    def __str__(self):
        return self.name

class Product(models.Model):
    brand = models.ForeignKey(Brand, on_delete=models.CASCADE, related_name='products')
    design_number = models.CharField(max_length=50, unique=True, help_text="Unique ID like VOL-1-002")
    fabric_type = models.CharField(max_length=50, help_text="e.g. Lawn, Cotton, Khaddar")
    volume = models.CharField(max_length=50, blank=True)
    
    # Financials
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
    sale_price = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Inventory (Decimal allows for meters/yards)
    stock_quantity = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    purchase_date = models.DateTimeField(default=timezone.now)
    
    def __str__(self):
        return f"{self.brand.name} - {self.design_number}"

class Supplier(models.Model):
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    
    def __str__(self):
        return self.name

class SupplierTransaction(models.Model):
    """
    Manages the 'Khata' (Ledger).
    PURCHASE = You bought stock (Credit/Payable increases)
    PAYMENT = You paid cash (Debit/Payable decreases)
    RETURN = You returned bad stock (Debit/Payable decreases)
    """
    TRANSACTION_TYPES = (
        ('PURCHASE', 'Stock Purchase (Credit)'),
        ('PAYMENT', 'Cash Payment (Debit)'),
        ('RETURN', 'Stock Return (Debit)'),
    )
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE, related_name='transactions')
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.CharField(max_length=255, blank=True)
    date = models.DateTimeField(default=timezone.now)

class Invoice(models.Model):
    invoice_number = models.CharField(max_length=20, unique=True, editable=False)
    customer_name = models.CharField(max_length=100, default="Walk-in Customer")
    phone = models.CharField(max_length=20, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # Payment & Discounts
    ORDER_TYPE_CHOICES = [
        ('WALKIN', 'Walk-in'), 
        ('ONLINE', 'Online'),
        ('RETURN', 'Return'),
        ('EXCHANGE', 'Exchange')
    ]
    PAYMENT_STATUS_CHOICES = [('PAID', 'Paid'), ('PENDING', 'Pending')]
    
    order_type = models.CharField(max_length=10, choices=ORDER_TYPE_CHOICES, default='WALKIN')
    payment_status = models.CharField(max_length=10, choices=PAYMENT_STATUS_CHOICES, default='PAID')
    
    payment_method = models.CharField(max_length=20, choices=[('CASH', 'Cash'), ('ONLINE', 'Online'), ('COD', 'Cash on Delivery')], default='CASH')
    
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('CANCELLED_RETURNED', 'Cancelled/Returned'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ACTIVE')
    
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2) # Final Bill
    
    # Online Order Details
    courier_name = models.CharField(max_length=50, blank=True)
    tracking_number = models.CharField(max_length=50, blank=True)
    customer_address = models.TextField(blank=True)
    
    def save(self, *args, **kwargs):
        # Auto-generate Invoice ID: INV-0001, INV-0002...
        if not self.invoice_number:
            last = Invoice.objects.all().order_by('id').last()
            if not last:
                self.invoice_number = 'INV-0001'
            else:
                try:
                    number = int(last.invoice_number.split('-')[1]) + 1
                    self.invoice_number = f'INV-{number:04d}'
                except:
                    self.invoice_number = f'INV-{timezone.now().timestamp()}'
        super().save(*args, **kwargs)

class InvoiceItem(models.Model):
    invoice = models.ForeignKey(Invoice, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity = models.DecimalField(max_digits=10, decimal_places=2)
    price_at_sale = models.DecimalField(max_digits=10, decimal_places=2) # Snapshot of price

class ReturnExchange(models.Model):
    TRANSACTION_TYPES = [('RETURN', 'Return'), ('EXCHANGE', 'Exchange')]
    
    transaction_type = models.CharField(max_length=10, choices=TRANSACTION_TYPES)
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='returns_exchanges')
    
    # Product being returned
    returned_product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name='returned_items')
    returned_qty = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Product being taken (only for Exchange)
    exchanged_product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name='exchanged_items', null=True, blank=True)
    exchanged_qty = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    # Financials
    amount_diff = models.DecimalField(max_digits=12, decimal_places=2, default=0, help_text="Positive means customer pays, negative means refund")
    date = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.transaction_type} - {self.invoice.invoice_number}"

class Expense(models.Model):
    EXPENSE_CATEGORIES = [
        ('RENT', 'Rent'),
        ('UTILITY', 'Utility Bill'),
        ('SALARY', 'Salary'),
        ('TEA_CONVEYANCE', 'Tea & Conveyance'),
        ('OTHER', 'Other'),
    ]
    
    date = models.DateTimeField(default=timezone.now)
    category = models.CharField(max_length=20, choices=EXPENSE_CATEGORIES, default='OTHER')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.CharField(max_length=255)

    def __str__(self):
        return f"{self.category} - {self.amount}"