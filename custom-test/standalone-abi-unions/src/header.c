#include "jayess.h"

void test_union_header(void) {
    struct JayessArgument_6_choice_0 input = {.tag = JayessArgument_6_choice_0_Tag_Boolean};
    struct JayessStatus_choice result = choice(input);
    if (result.ok && result.value.tag == JayessReturn_choice_Tag_String) {
        struct JayessOwnedBuffer text = result.value.variant_2;
        (void)text;
    }
    jayess_free_status_choice(result);
}
