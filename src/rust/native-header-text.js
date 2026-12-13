export const cIdentifierStart = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_";
export const cReservedNames = `
  alignas alignof and and_eq asm auto bitand bitor bool break case catch char char8_t char16_t char32_t
  class compl concept const consteval constexpr constinit const_cast continue co_await co_return co_yield
  decltype default delete do double dynamic_cast else enum explicit export extern false float for friend
  goto if inline int long mutable namespace new noexcept not not_eq nullptr operator or or_eq private
  protected public register reinterpret_cast requires restrict return short signed sizeof static
  static_assert static_cast struct switch template this thread_local throw true try typedef typeid
  typename typeof typeof_unqual union unsigned using virtual void volatile wchar_t while xor xor_eq
  _Alignas _Alignof _Atomic _BitInt _Bool _Complex _Generic _Imaginary _Noreturn _Static_assert _Thread_local
  int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t size_t
`;

export const nativeHeaderGuard = "JAYESS_GENERATED_LIBRARY_H";
export const nativeHeaderStart = `#ifndef ${nativeHeaderGuard}
#define ${nativeHeaderGuard}

#include <stdint.h>
`;
export const nativeHeaderOpen = `
#ifdef __cplusplus
extern "C" {
#endif

`;
export const nativeHeaderEnd = `

#ifdef __cplusplus
}
#endif

#endif
`;
