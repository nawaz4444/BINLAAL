"""Authentication endpoints for the SPA (token-based)."""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.contrib.auth import authenticate


class LoginView(APIView):
    """POST {username, password} -> {token, username}. Open endpoint."""
    permission_classes = [AllowAny]
    authentication_classes = []  # don't require a token to log in

    def post(self, request):
        username = (request.data.get('username') or '').strip()
        password = request.data.get('password') or ''
        if not username or not password:
            return Response({'detail': 'Username and password are required.'},
                            status=status.HTTP_400_BAD_REQUEST)
        user = authenticate(username=username, password=password)
        if user is None or not user.is_active:
            return Response({'detail': 'Invalid username or password.'},
                            status=status.HTTP_401_UNAUTHORIZED)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'username': user.username})


class LogoutView(APIView):
    """POST -> invalidates the caller's token."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'detail': 'Logged out.'})


class MeView(APIView):
    """GET -> confirms the token is valid and returns the current user."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({'username': request.user.username,
                         'is_staff': request.user.is_staff})
