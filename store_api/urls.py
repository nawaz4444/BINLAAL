from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import BrandViewSet, ProductViewSet, SupplierViewSet, InvoiceViewSet, ZakatReportView, ReturnExchangeViewSet, ExpenseViewSet, BusinessSummaryView
from .auth_views import LoginView, LogoutView, MeView

router = DefaultRouter()
router.register(r'brands', BrandViewSet)
router.register(r'products', ProductViewSet)
router.register(r'suppliers', SupplierViewSet)
router.register(r'invoices', InvoiceViewSet)
router.register(r'return-exchange', ReturnExchangeViewSet)
router.register(r'expenses', ExpenseViewSet)

urlpatterns = [
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', MeView.as_view(), name='me'),
    path('', include(router.urls)),
    path('reports/zakat/', ZakatReportView.as_view(), name='zakat-report'),
    path('reports/summary/', BusinessSummaryView.as_view(), name='business-summary'),
]