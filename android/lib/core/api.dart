import 'package:dio/dio.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:path_provider/path_provider.dart';
import 'auth_store.dart';

const String _kApiBase =
    String.fromEnvironment('API_URL', defaultValue: 'http://192.168.1.26:4000');

class ApiError implements Exception {
  final int statusCode;
  final String message;
  final String? code;

  ApiError(this.statusCode, this.message, [this.code]);

  @override
  String toString() => 'ApiError($statusCode): $message';
}

class ApiClient {
  late final Dio _dio;
  final AuthStore _auth;

  ApiClient(this._auth);

  Future<void> init() async {
    final dir = await getApplicationDocumentsDirectory();
    final jar = PersistCookieJar(storage: FileStorage('${dir.path}/.cookies'));

    _dio = Dio(BaseOptions(
      baseUrl: _kApiBase,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 30),
    ));
    _dio.interceptors.add(CookieManager(jar));
    _dio.interceptors.add(_AuthInterceptor(_auth, _dio));
  }

  Future<dynamic> get(String path) async {
    final r = await _dio.get<dynamic>(path);
    return r.data;
  }

  Future<dynamic> post(String path, {dynamic data}) async {
    final r = await _dio.post<dynamic>(path, data: data);
    return r.data;
  }

  Future<dynamic> patch(String path, {dynamic data}) async {
    final r = await _dio.patch<dynamic>(path, data: data);
    return r.data;
  }
}

class _AuthInterceptor extends Interceptor {
  final AuthStore _auth;
  final Dio _dio;
  bool _refreshing = false;

  _AuthInterceptor(this._auth, this._dio);

  @override
  Future<void> onRequest(
      RequestOptions options, RequestInterceptorHandler handler) async {
    final token = await _auth.getToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
      DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401 && !_refreshing) {
      _refreshing = true;
      try {
        final res = await _dio.post<Map<String, dynamic>>('/auth/refresh');
        final newToken = (res.data!['accessToken'] as String);
        await _auth.setToken(newToken);
        final opts = err.requestOptions;
        opts.headers['Authorization'] = 'Bearer $newToken';
        final retried = await _dio.fetch<dynamic>(opts);
        handler.resolve(retried);
        return;
      } catch (_) {
        await _auth.clear();
      } finally {
        _refreshing = false;
      }
    }
    final data = err.response?.data;
    final message = data is Map ? (data['message'] as String? ?? 'Unknown error') : 'Network error';
    final code = data is Map ? (data['details']?['code'] as String?) : null;
    handler.reject(DioException(
      requestOptions: err.requestOptions,
      error: ApiError(err.response?.statusCode ?? 0, message, code),
      type: err.type,
    ));
  }
}
