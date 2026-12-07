#include "jayess.h"

_Static_assert(JayessArgument_6_choice_0_Tag_Null == 0, "null argument tag");
_Static_assert(JayessReturn_choice_Tag_Boolean == 1, "boolean result tag");
_Static_assert(JayessReturn_choice_Tag_String == 2, "string result tag");

void verify_choice_header(void) {
    struct JayessArgument_6_choice_0 value = {
        .tag = JayessArgument_6_choice_0_Tag_Boolean,
        .variant_1 = 1
    };
    struct JayessStatus_choice result = choice(value);
    jayess_free_status_choice(result);
}
