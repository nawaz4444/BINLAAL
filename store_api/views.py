from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from django.core.exceptions import ValidationError
from decimal import Decimal

from .models import Brand, Product, Supplier, Invoice, ReturnExchange
from .serializers import *
from .services import InventoryService, FinanceService

class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    search_fields = ['design_number', 'brand__name'] # Requires 'django-filter' or manual filtering

class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer

    @action(detail=True, methods=['post'])
    def add_transaction(self, request, pk=None):
        """
        API: POST /api/suppliers/{id}/add_transaction/
        Body: { "transaction_type": "PAYMENT", "amount": 5000, "description": "Cash given" }
        """
        supplier = self.get_object()
        serializer = SupplierTransactionSerializer(data={
            **request.data, 
            'supplier': supplier.id
        })
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'])
    def ledger(self, request, pk=None):
        """
        API: GET /api/suppliers/{id}/ledger/
        Returns list of transactions with running balance
        """
        supplier = self.get_object()
        # Fetch oldest first to calculate running balance
        transactions = supplier.transactions.all().order_by('date', 'id') 
        
        data = []
        balance = Decimal(0)
        
        for t in transactions:
            if t.transaction_type == 'PURCHASE':
                balance += t.amount
            else:
                # PAYMENT or RETURN reduces the payable balance
                balance -= t.amount
            
            serialized = SupplierTransactionSerializer(t).data
            serialized['running_balance'] = balance
            data.append(serialized)
            
        # Return newest first
        data.reverse()
        return Response(data)

class InvoiceViewSet(viewsets.ModelViewSet):
    queryset = Invoice.objects.all().order_by('-created_at')
    serializer_class = InvoiceSerializer

    def create(self, request, *args, **kwargs):
        """
        API: POST /api/invoices/
        Body: { "customer_name": "Ali", "total_amount": 1000, "items": [{"product_id": 1, "quantity": 2}] }
        """
        try:
            invoice = InventoryService.create_invoice(request.data)
            serializer = self.get_serializer(invoice)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"error": "System Error: " + str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    def mark_as_paid(self, request, pk=None):
        """
        API: POST /api/invoices/{id}/mark_as_paid/
        Sets payment_status to PAID
        """
        invoice = self.get_object()
        invoice.payment_status = 'PAID'
        invoice.save()
        return Response({'status': 'paid', 'message': f'Invoice {invoice.invoice_number} marked as PAID'})

    @action(detail=True, methods=['post'])
    def mark_as_returned(self, request, pk=None):
        """
        API: POST /api/invoices/{id}/mark_as_returned/
        Marks invoice as CANCELLED_RETURNED and increments stock.
        """
        try:
            invoice = InventoryService.restock_invoice(pk)
            return Response({
                'status': 'returned', 
                'message': f'Order {invoice.invoice_number} cancelled and items returned to stock.'
            })
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ZakatReportView(APIView):
    def get(self, request):
        data = FinanceService.calculate_zakat_report()
        return Response(data)

class BusinessSummaryView(APIView):
    def get(self, request):
        data = FinanceService.get_business_summary()
        return Response(data)

class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all().order_by('-date')
    serializer_class = ExpenseSerializer

class ReturnExchangeViewSet(viewsets.ModelViewSet):
    queryset = ReturnExchange.objects.all().order_by('-date')
    serializer_class = ReturnExchangeSerializer

    @action(detail=False, methods=['post'])
    def process_return(self, request):
        try:
            invoice = InventoryService.process_return(request.data)
            return Response(InvoiceSerializer(invoice).data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def process_exchange(self, request):
        try:
            invoice = InventoryService.process_exchange(request.data)
            return Response(InvoiceSerializer(invoice).data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)