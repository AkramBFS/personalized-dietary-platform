import math
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from django_ratelimit.exceptions import Ratelimited


def custom_exception_handler(exc, context):
    if isinstance(exc, Ratelimited):
        return Response({
            "status": "error",
            "message": "Too many attempts, please try again shortly.",
            "code": "RATE_LIMITED"
        }, status=status.HTTP_429_TOO_MANY_REQUESTS)

    response = exception_handler(exc, context)

    if response is not None:
        error_data = {"status": "error"}
        data = response.data

        if isinstance(data, dict):
            if 'message' in data:
                error_data['message'] = data['message']
            elif 'detail' in data:
                error_data['message'] = str(data['detail'])
            else:
                error_data['message'] = 'Validation failed'
                error_data['errors']  = data

            if 'code' in data:
                error_data['code'] = data['code']

        elif isinstance(data, list):
            error_data['message'] = str(data[0]) if data else 'An error occurred'
        else:
            error_data['message'] = str(data)

        raw_msg = str(error_data.get('message', '')).strip()

        if response.status_code == 401:
            if (
                not raw_msg
                or 'given token not valid' in raw_msg.lower()
                or 'authentication credentials were not provided' in raw_msg.lower()
                or 'token is invalid or expired' in raw_msg.lower()
            ):
                error_data['message'] = 'Please log in to continue.'
            error_data.setdefault('code', 'UNAUTHORIZED')
        elif response.status_code == 403:
            error_data.setdefault('message', 'You do not have permission to perform this action.')
            error_data.setdefault('code',    'PERMISSION_DENIED')
        elif response.status_code == 404:
            if not raw_msg or raw_msg.lower() in ('not found.', 'invalid page.'):
                error_data['message'] = 'The requested item could not be found.'
            error_data.setdefault('code', 'NOT_FOUND')
        elif response.status_code == 405:
            error_data.setdefault('message', 'Method not allowed.')
            error_data.setdefault('code',    'METHOD_NOT_ALLOWED')
        elif response.status_code == 429:
            wait = getattr(exc, 'wait', None)
            if wait is not None:
                try:
                    wait_sec = max(1, int(math.ceil(float(wait))))
                    error_data['retry_after'] = wait_sec
                    error_data['message'] = f'Too many attempts, try again in {wait_sec} seconds.'
                except (TypeError, ValueError):
                    error_data['message'] = 'Too many attempts, please try again shortly.'
            else:
                error_data['message'] = 'Too many attempts, please try again shortly.'
            error_data.setdefault('code', 'RATE_LIMITED')

        response.data = error_data

    return response
