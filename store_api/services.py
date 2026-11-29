from django.db import transaction
from django.db.models import Sum, F
from django.core.exceptions import ValidationError
from django.utils import timezone
from decimal import Decimal
from .models import Product, Invoice, InvoiceItem, SupplierTransaction, ReturnExchange, Expense

class InventoryService:
    @staticmethod
    def create_invoice(data):
        """
        Creates an invoice and automatically deducts stock safely.
        """
        items_data = data.pop('items')
        initial_total = data.pop('total_amount', Decimal('0.00'))
        
        with transaction.atomic():
            # 1. Create Invoice Header
            invoice = Invoice.objects.create(total_amount=initial_total, **data)
            
            calculated_total = Decimal(0)
            
            for item in items_data:
                product_id = item.get('product_id')
                qty = Decimal(item.get('quantity'))
                
                # 2. Lock Row (Prevent 2 people selling same item at once)
                product = Product.objects.select_for_update().get(pk=product_id)
                
                # 3. Validation
                if product.stock_quantity < qty:
                    raise ValidationError(f"Insufficient stock for {product.design_number}. Available: {product.stock_quantity}")
                
                # 4. Deduct Stock
                product.stock_quantity -= qty
                product.save()
                
                # 5. Create Line Item
                line_total = product.sale_price * qty
                calculated_total += line_total
                
                InvoiceItem.objects.create(
                    invoice=invoice,
                    product=product,
                    quantity=qty,
                    price_at_sale=product.sale_price
                )
            
            # 6. Set Final Total
            discount = Decimal(str(invoice.discount_amount or 0))
            invoice.total_amount = max(Decimal('0.00'), calculated_total - discount)
            invoice.save(update_fields=['total_amount'])
            return invoice

    @staticmethod
    def restock_invoice(invoice_id):
        """
        Marks an invoice as CANCELLED_RETURNED and returns items to stock.
        """
        with transaction.atomic():
            # 1. Lock the invoice row
            invoice = Invoice.objects.select_for_update().get(pk=invoice_id)
            
            # 2. Prevent double restocking
            if invoice.status == 'CANCELLED_RETURNED':
                 raise ValidationError("This order has already been marked as returned.")
            
            # 3. Increment stock for each item
            for item in invoice.items.all():
                product = item.product
                # Lock product row as well
                product = Product.objects.select_for_update().get(pk=product.id)
                product.stock_quantity += item.quantity
                product.save()
            
            # 4. Update status
            invoice.status = 'CANCELLED_RETURNED'
            invoice.save()
            
            return invoice

    @staticmethod
    def process_return(data):
        """
        Handles returning multiple items: +stock, create RETURN Invoice.
        """
        original_invoice_id = data.get('invoice_id')
        items = data.get('items', [])
        
        with transaction.atomic():
            original_invoice = Invoice.objects.get(pk=original_invoice_id)
            
            # 1. Create Return Invoice
            return_invoice = Invoice.objects.create(
                customer_name=original_invoice.customer_name,
                phone=original_invoice.phone,
                order_type='RETURN',
                payment_status='PAID',
                payment_method=original_invoice.payment_method,
                total_amount=0, # Calculated below
                discount_amount=0
            )

            total_refund = Decimal(0)

            for item in items:
                product_id = item.get('product_id')
                qty = Decimal(item.get('quantity'))
                
                # Update Stock
                product = Product.objects.select_for_update().get(pk=product_id)
                product.stock_quantity += qty
                product.save()

                # Create Invoice Item (Negative Qty)
                refund_val = product.sale_price * qty
                total_refund += refund_val

                InvoiceItem.objects.create(
                    invoice=return_invoice,
                    product=product,
                    quantity=-qty,
                    price_at_sale=product.sale_price
                )

                # Legacy Log
                ReturnExchange.objects.create(
                    transaction_type='RETURN',
                    invoice=original_invoice,
                    returned_product=product,
                    returned_qty=qty,
                    amount_diff=-refund_val
                )

            return_invoice.total_amount = -total_refund
            return_invoice.save()
            return return_invoice

    @staticmethod
    def process_exchange(data):
        """
        Handles exchange: +stock (return), -stock (new), create EXCHANGE Invoice.
        """
        original_invoice_id = data.get('invoice_id')
        
        # Returned Item
        ret_product_id = data.get('returned_product_id')
        ret_qty = Decimal(data.get('returned_qty'))
        
        # Exchanged Item (New)
        new_product_id = data.get('exchanged_product_id')
        new_qty = Decimal(data.get('exchanged_qty'))
        
        amount_diff = Decimal(data.get('amount_diff'))

        with transaction.atomic():
            original_invoice = Invoice.objects.get(pk=original_invoice_id)

            # 1. Create Exchange Invoice
            exchange_invoice = Invoice.objects.create(
                customer_name=original_invoice.customer_name,
                phone=original_invoice.phone,
                order_type='EXCHANGE',
                payment_status='PAID',
                payment_method=original_invoice.payment_method,
                total_amount=amount_diff,
                discount_amount=0
            )

            # 2. Increase stock of returned item
            ret_product = Product.objects.select_for_update().get(pk=ret_product_id)
            ret_product.stock_quantity += ret_qty
            ret_product.save()

            InvoiceItem.objects.create(
                invoice=exchange_invoice,
                product=ret_product,
                quantity=-ret_qty,
                price_at_sale=ret_product.sale_price
            )

            # 3. Decrease stock of new item
            new_product = Product.objects.select_for_update().get(pk=new_product_id)
            if new_product.stock_quantity < new_qty:
                raise ValidationError(f"Insufficient stock for {new_product.design_number}")
            new_product.stock_quantity -= new_qty
            new_product.save()

            InvoiceItem.objects.create(
                invoice=exchange_invoice,
                product=new_product,
                quantity=new_qty,
                price_at_sale=new_product.sale_price
            )

            # 4. Legacy Log Transaction
            ReturnExchange.objects.create(
                transaction_type='EXCHANGE',
                invoice=original_invoice,
                returned_product=ret_product,
                returned_qty=ret_qty,
                exchanged_product=new_product,
                exchanged_qty=new_qty,
                amount_diff=amount_diff
            )
            
            return exchange_invoice

class FinanceService:
    @staticmethod
    def get_supplier_balance(supplier_id):
        """
        Calculates: (Total Purchased) - (Total Paid + Returns)
        Positive Result = You OWE the supplier.
        """
        credits = SupplierTransaction.objects.filter(
            supplier_id=supplier_id, transaction_type='PURCHASE'
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        
        debits = SupplierTransaction.objects.filter(
            supplier_id=supplier_id, transaction_type__in=['PAYMENT', 'RETURN']
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        
        return credits - debits

    @staticmethod
    def calculate_zakat_report():
        """
        Zakat Rule: 2.5% of Current Inventory Value
        """
        # Calculate Value of all unsold stock at COST PRICE
        total_stock_value = Product.objects.aggregate(
            value=Sum(F('stock_quantity') * F('purchase_price'))
        )['value'] or Decimal(0)
        
        zakat_payable = total_stock_value * Decimal('0.025')
        
        return {
            "total_inventory_value": total_stock_value,
            "zakat_percentage": "2.5%",
            "zakat_payable_amount": zakat_payable,
            "generated_at": timezone.now()
        }

    @staticmethod
    def get_business_summary():
        """
        Calculates Overall Sales, Expenses, and Supplier Payments.
        """
        total_sales = Invoice.objects.filter(status='ACTIVE').aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        total_expenses = Expense.objects.aggregate(Sum('amount'))['amount__sum'] or 0
        total_supplier_payments = SupplierTransaction.objects.filter(transaction_type='PAYMENT').aggregate(Sum('amount'))['amount__sum'] or 0
        
        balance = total_sales - total_expenses - total_supplier_payments

        return {
            "total_sales": total_sales,
            "total_expenses": total_expenses,
            "total_supplier_payments": total_supplier_payments,
            "net_balance": balance
        }