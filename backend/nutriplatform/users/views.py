import logging
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated 
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework import status

from .serializers import (
    RegisterClientSerializer,
    RegisterNutritionistSerializer,
    LoginSerializer,
    LogoutSerializer,
    get_tokens_for_user,
)
from .throttles import (
    LoginCompositeThrottle,
    LoginIPThrottle,
    RegistrationRateThrottle,
)

logger = logging.getLogger(__name__)


class RegisterClientView(APIView):
    permission_classes = [AllowAny]
    parser_classes     = [MultiPartParser, FormParser]
    throttle_classes   = [RegistrationRateThrottle]

    def post(self, request):
        serializer = RegisterClientSerializer(data=request.data)
        if serializer.is_valid():
            user, client = serializer.save()
            tokens = get_tokens_for_user(user)
            return Response({
                "status": "success",
                "data": {
                    "user": {
                        "id":       user.id,
                        "username": user.username,
                        "email":    user.email,
                        "role":     user.role,
                    },
                    "tokens": tokens,
                    "client": {
                        "client_id": client.client_id,
                        "bmi":       client.bmi,
                        "bmr":       client.bmr,
                    }
                }
            }, status=status.HTTP_201_CREATED)

        return Response({
            "status": "error",
            "message": "Validation failed",
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


class RegisterNutritionistView(APIView):
    permission_classes = [AllowAny]
    parser_classes     = [MultiPartParser, FormParser]
    throttle_classes   = [RegistrationRateThrottle]

    def post(self, request):
        try:
            serializer = RegisterNutritionistSerializer(data=request.data)

            if serializer.is_valid():
                user, nutritionist = serializer.save()

                return Response({
                    "status": "success",
                    "data": {
                        "user": {
                            "id": user.id,
                            "role": user.role,
                        },
                        "nutritionist": {
                            "nutritionist_id": nutritionist.nutritionist_id,
                            "approval_status": nutritionist.approval_status,
                            "rating": nutritionist.rating,
                        }
                    }
                }, status=status.HTTP_201_CREATED)

            return Response({
                "errors": serializer.errors
            }, status=400)

        except Exception:
            logger.exception("Unhandled error during nutritionist registration")
            return Response(
                {
                    "status": "error",
                    "message": "An unexpected error occurred during registration.",
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class LoginView(APIView):
    permission_classes = [AllowAny]
    parser_classes     = [JSONParser, FormParser]
    throttle_classes   = [LoginCompositeThrottle, LoginIPThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            user   = serializer.validated_data['user']
            tokens = get_tokens_for_user(user)
            return Response({
                "status": "success",
                "data": {
                    "tokens": tokens,
                    "user": {
                        "id":        user.id,
                        "email":     user.email,
                        "role":      user.role,
                        "is_active": user.is_active,
                    }
                }
            }, status=status.HTTP_200_OK)

        # Check if error is an account approval restriction
        errors = serializer.errors
        code = None
        detail = None
        rejection_reason = None

        if isinstance(errors, dict):
            if 'code' in errors:
                c = errors['code']
                code = c[0] if isinstance(c, list) else c
                d = errors.get('detail', [])
                detail = d[0] if isinstance(d, list) else d
                r = errors.get('rejection_reason', [])
                rejection_reason = r[0] if isinstance(r, list) else r
            elif 'non_field_errors' in errors:
                nfe = errors['non_field_errors']
                if nfe and isinstance(nfe[0], dict):
                    code = nfe[0].get('code')
                    detail = nfe[0].get('detail')
                    rejection_reason = nfe[0].get('rejection_reason')

        if code in ['ACCOUNT_PENDING', 'ACCOUNT_REJECTED']:
            return Response({
                "status": "error",
                "message": str(detail) if detail else f"Account approval {code.replace('ACCOUNT_', '').lower()}.",
                "code": str(code),
                "rejection_reason": rejection_reason
            }, status=status.HTTP_403_FORBIDDEN)

        return Response({
            "status": "error",
            "message": "Invalid credentials",
            "errors": serializer.errors
        }, status=status.HTTP_401_UNAUTHORIZED)
    
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"status": "success", "message": "Logged out successfully."},
                status=status.HTTP_204_NO_CONTENT
            )

        return Response({
            "status": "error",
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)