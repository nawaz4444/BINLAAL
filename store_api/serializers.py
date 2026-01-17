from rest_framework import serializers
from .models import Brand, Product, Supplier, SupplierTransaction, Invoice, InvoiceItem, ReturnExchange, Expense
from .services import FinanceService

class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = '__all__'

class ProductSerializer(serializers.ModelSerializer):
    brand_name = serializers.CharField(source='brand.name', read_only=True)
    
    class Meta:
        model = Product
        fields = '__all__'

class SupplierTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupplierTransaction
        fields = '__all__'

class SupplierSerializer(serializers.ModelSerializer):
    balance = serializers.SerializerMethodField()

    class Meta:
        model = Supplier
        fields = ['id', 'name', 'phone', 'address', 'balance']

    def get_balance(self, obj):
        return FinanceService.get_supplier_balance(obj.id)

class InvoiceItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.design_number', read_only=True)
    product_brand = serializers.CharField(source='product.brand.name', read_only=True)

    class Meta:
        model = InvoiceItem
        fields = ['product', 'product_name', 'product_brand', 'quantity', 'price_at_sale']

class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Invoice
        fields = '__all__'

class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = '__all__'

class ReturnExchangeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnExchange
        fields = '__all__'